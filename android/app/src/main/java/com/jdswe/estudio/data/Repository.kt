package com.jdswe.estudio.data

import com.jdswe.estudio.data.auth.Session
import com.jdswe.estudio.data.auth.SessionStore
import com.jdswe.estudio.data.local.ItemDao
import com.jdswe.estudio.data.local.ItemEntity
import com.jdswe.estudio.data.remote.ApiException
import com.jdswe.estudio.data.remote.AuthResponse
import com.jdswe.estudio.data.remote.ItemRow
import com.jdswe.estudio.data.remote.SupabaseApi
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.map
import kotlinx.coroutines.sync.Mutex
import kotlinx.coroutines.sync.withLock
import kotlinx.serialization.json.JsonElement
import kotlinx.serialization.json.JsonObject
import kotlinx.serialization.json.contentOrNull
import kotlinx.serialization.json.jsonObject
import kotlinx.serialization.json.jsonPrimitive
import java.time.Instant
import java.time.OffsetDateTime
import java.util.UUID

/** A stored item with its parsed JSON fields. */
data class Item(val id: String, val kind: String, val data: JsonObject, val updatedAt: String)

class PendingAccountEditsException : Exception()

enum class SyncState { Idle, Running, Ok, Error, Offline }

/**
 * Single source of truth: the UI reads Room, writes go to Room marked dirty, and [sync] reconciles
 * with Supabase using the same protocol as the web (push dirty, pull since last pull, newest wins).
 */
class Repository(
    private val dao: ItemDao,
    private val api: SupabaseApi,
    private val sessions: SessionStore,
) {
    private val json = api.json
    private val mutex = Mutex()
    private val _state = MutableStateFlow(SyncState.Idle)
    val syncState: StateFlow<SyncState> = _state

    val session: Flow<Session?> = sessions.session

    fun observe(kind: String): Flow<List<Item>> = dao.observeKind(kind).map { rows -> rows.map { it.toItem() } }

    suspend fun get(id: String): Item? = dao.get(id)?.takeIf { !it.deleted }?.toItem()

    suspend fun put(kind: String, data: JsonObject, id: String? = null): String? = mutex.withLock {
        if (sessions.current() == null) return@withLock null
        val key = id ?: UUID.randomUUID().toString()
        dao.upsert(listOf(ItemEntity(key, kind, data.toString(), deleted = false, updatedAt = now(), dirty = true)))
        key
    }

    suspend fun patch(id: String, changes: Map<String, JsonElement>) = mutex.withLock {
        if (sessions.current() == null) return@withLock
        val cur = dao.get(id) ?: return@withLock
        val merged = JsonObject(parse(cur.data) + changes)
        dao.upsert(listOf(cur.copy(data = merged.toString(), updatedAt = now(), dirty = true)))
    }

    /** Soft delete so the deletion reaches the other devices. */
    suspend fun remove(id: String) = mutex.withLock {
        if (sessions.current() == null) return@withLock
        val cur = dao.get(id) ?: return@withLock
        dao.upsert(listOf(cur.copy(deleted = true, updatedAt = now(), dirty = true)))
    }

    // ---------- auth ----------

    suspend fun signIn(email: String, password: String) = mutex.withLock {
        acceptSession(api.signIn(email.trim(), password))
    }

    /** A signup may require email confirmation before a session is issued. */
    suspend fun signUp(email: String, password: String, name: String): Boolean = mutex.withLock {
        val auth = api.signUp(email.trim(), password, name.trim()) ?: return@withLock false
        acceptSession(auth)
        true
    }

    suspend fun recover(email: String) = api.recover(email.trim())

    private suspend fun acceptSession(auth: AuthResponse) {
        val owner = sessions.pendingOwner()
        if (owner != null && owner != auth.user.id) throw PendingAccountEditsException()
        keep(auth)
        sessions.setLastPull(SessionStore.EPOCH)
        syncLocked()
    }

    suspend fun signOut(): Boolean = mutex.withLock {
        if (dao.dirty().isNotEmpty()) {
            syncLocked()
            if (dao.dirty().isNotEmpty()) return@withLock false
        }
        sessions.current()?.let { api.signOut(it.accessToken) }
        dao.clear()
        sessions.clear()
        _state.value = SyncState.Idle
        true
    }

    private suspend fun keep(r: AuthResponse) {
        val name = r.user.metadata?.get("name")?.jsonPrimitive?.contentOrNull.orEmpty()
        sessions.save(
            Session(r.accessToken, r.refreshToken, System.currentTimeMillis() + r.expiresIn * 1000, r.user.id, r.user.email.orEmpty(), name),
        )
    }

    private suspend fun validSession(): Session? {
        val s = sessions.current() ?: run {
            _state.value = SyncState.Idle
            return null
        }
        if (s.expiresAt - System.currentTimeMillis() > 60_000) return s
        return try {
            keep(api.refresh(s.refreshToken)); sessions.current()
        } catch (e: ApiException) {
            // A revoked or expired refresh token means the user has to sign in again.
            if (e.status in setOf(400, 401, 403)) {
                if (dao.dirty().isEmpty()) {
                    dao.clear()
                    sessions.clear()
                } else {
                    sessions.requireSignIn(s.userId)
                }
            }
            _state.value = SyncState.Error
            null
        }
    }

    // ---------- sync ----------

    suspend fun sync(): Boolean = mutex.withLock { syncLocked() }

    private suspend fun syncLocked(): Boolean {
        _state.value = SyncState.Running
        return try {
            val s = validSession() ?: return false
            val dirty = dao.dirty()
            api.push(s.accessToken, dirty.map { ItemRow(it.id, s.userId, it.kind, parse(it.data), it.deleted, it.updatedAt) })
            dirty.forEach { dao.markCleanOne(it.id, it.updatedAt) }

            val last = sessions.lastPull()
            // Look back 10 minutes like the web, to tolerate clock skew between devices.
            val since = Instant.parse(normalize(last)).minusSeconds(600).toString()
            val rows = api.pull(s.accessToken, since)
            var max = last
            val apply = rows.mapNotNull { r ->
                if (isNewer(r.updatedAt, max)) max = r.updatedAt
                val local = dao.get(r.id)
                if (shouldApplyRemote(local?.dirty, local?.updatedAt, r.updatedAt)) {
                    ItemEntity(r.id, r.kind, r.data.toString(), r.deleted, r.updatedAt, dirty = false)
                } else null
            }
            if (apply.isNotEmpty()) dao.upsert(apply)
            sessions.setLastPull(max)
            _state.value = SyncState.Ok
            true
        } catch (e: java.io.IOException) {
            _state.value = SyncState.Offline; false
        } catch (e: Exception) {
            _state.value = SyncState.Error; false
        }
    }

    private fun ItemEntity.toItem() = Item(id, kind, parse(data), updatedAt)
    private fun parse(s: String): JsonObject = runCatching { json.parseToJsonElement(s).jsonObject }.getOrDefault(JsonObject(emptyMap()))

    companion object {
        fun now(): String = Instant.now().toString()

        /** Postgres may send `+00:00` offsets; [Instant.parse] needs a `Z`. */
        fun normalize(ts: String): String = OffsetDateTime.parse(ts).toInstant().toString()

        fun isNewer(a: String, b: String): Boolean =
            OffsetDateTime.parse(a).toInstant().isAfter(OffsetDateTime.parse(b).toInstant())

        /** Remote wins unless the local copy has unpushed edits or is already newer. */
        fun shouldApplyRemote(localDirty: Boolean?, localUpdatedAt: String?, remoteUpdatedAt: String): Boolean {
            if (localDirty == null || localUpdatedAt == null) return true
            if (localDirty) return false
            return isNewer(remoteUpdatedAt, localUpdatedAt)
        }
    }
}
