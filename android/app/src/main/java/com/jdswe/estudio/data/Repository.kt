package com.jdswe.estudio.data

import com.jdswe.estudio.domain.AuthGateway
import com.jdswe.estudio.domain.BitGateway
import com.jdswe.estudio.domain.Item
import com.jdswe.estudio.domain.ItemStore
import com.jdswe.estudio.domain.PendingAccountEditsException
import com.jdswe.estudio.domain.ProfileGateway
import com.jdswe.estudio.domain.Session
import com.jdswe.estudio.domain.SyncState
import com.jdswe.estudio.domain.ToolResult
import com.jdswe.estudio.domain.UsernameResult
import com.jdswe.estudio.data.auth.Pkce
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
import kotlinx.serialization.json.JsonArray
import kotlinx.serialization.json.JsonElement
import kotlinx.serialization.json.JsonObject
import kotlinx.serialization.json.JsonPrimitive
import kotlinx.serialization.json.buildJsonObject
import kotlinx.serialization.json.intOrNull
import kotlinx.serialization.json.put
import kotlinx.serialization.json.contentOrNull
import kotlinx.serialization.json.jsonObject
import kotlinx.serialization.json.jsonPrimitive
import java.time.Instant
import java.time.LocalDate
import java.time.LocalTime
import java.time.OffsetDateTime
import java.util.UUID

/**
 * Single source of truth: the UI reads Room, writes go to Room marked dirty, and [sync] reconciles
 * with Supabase using the same protocol as the web (push dirty, pull since last pull, newest wins).
 */
class Repository(
    private val dao: ItemDao,
    private val api: SupabaseApi,
    private val sessions: SessionStore,
) : ItemStore, AuthGateway, ProfileGateway, BitGateway {
    private val json = api.json
    private val mutex = Mutex()
    private val _state = MutableStateFlow(SyncState.Idle)
    override val syncState: StateFlow<SyncState> = _state

    override val session: Flow<Session?> = sessions.session

    override fun observe(kind: String): Flow<List<Item>> = dao.observeKind(kind).map { rows -> rows.map { it.toItem() } }

    override suspend fun get(id: String): Item? = dao.get(id)?.takeIf { !it.deleted }?.toItem()

    override suspend fun put(kind: String, data: JsonObject, id: String?): String? = mutex.withLock {
        if (sessions.current() == null) return@withLock null
        val key = id ?: UUID.randomUUID().toString()
        dao.upsert(listOf(ItemEntity(key, kind, data.toString(), deleted = false, updatedAt = now(), dirty = true)))
        key
    }

    override suspend fun patch(id: String, changes: Map<String, JsonElement>): Unit = mutex.withLock {
        if (sessions.current() == null) return@withLock
        val cur = dao.get(id) ?: return@withLock
        val merged = JsonObject(parse(cur.data) + changes)
        dao.upsert(listOf(cur.copy(data = merged.toString(), updatedAt = now(), dirty = true)))
    }

    /** Soft delete so the deletion reaches the other devices. */
    override suspend fun remove(id: String): Unit = mutex.withLock {
        if (sessions.current() == null) return@withLock
        val cur = dao.get(id) ?: return@withLock
        dao.upsert(listOf(cur.copy(deleted = true, updatedAt = now(), dirty = true)))
    }

    // ---------- auth ----------

    override suspend fun signIn(email: String, password: String): Unit = mutex.withLock {
        acceptSession(api.signIn(email.trim(), password), "email")
    }

    /** A signup may require email confirmation before a session is issued. */
    override suspend fun signUp(email: String, password: String, name: String): Boolean = mutex.withLock {
        val auth = api.signUp(email.trim(), password, name.trim()) ?: return@withLock false
        acceptSession(auth, "email")
        true
    }

    override suspend fun recover(email: String) { api.recover(email.trim()) }

    /** Builds the provider URL and keeps the PKCE verifier on this device for the callback. */
    override suspend fun startOAuth(provider: String): String {
        val verifier = Pkce.verifier()
        // The provider travels with the verifier so the session knows how it started.
        sessions.saveOAuthVerifier("$provider|$verifier")
        return api.oauthUrl(provider, OAUTH_REDIRECT, Pkce.challenge(verifier))
    }

    /** Exchanges the deep-link code for a session; the verifier is single use. */
    override suspend fun completeOAuth(code: String): Unit = mutex.withLock {
        val saved = sessions.takeOAuthVerifier() ?: throw IllegalStateException("Missing OAuth verifier")
        val provider = saved.substringBefore('|', "").ifBlank { null }
        val verifier = saved.substringAfter('|')
        acceptSession(api.exchangeOAuthCode(code, verifier), provider)
    }

    override suspend fun enabledProviders(): Set<String> = runCatching { api.oauthProviders() }.getOrDefault(emptySet())

    private suspend fun acceptSession(auth: AuthResponse, method: String?) {
        val resolved = signInMethod(method, null, auth.user.appMetadata?.get("provider")?.jsonPrimitive?.contentOrNull)
        val owner = sessions.pendingOwner()
        // Pending edits belong to one account: the same user with another method is another account (#187).
        if (owner != null && owner != accountKey(auth.user.id, resolved)) throw PendingAccountEditsException()
        keep(auth, resolved)
        sessions.setLastPull(SessionStore.EPOCH)
        syncLocked()
    }

    override suspend fun signOut(): Boolean = mutex.withLock {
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

    /** Deletes the account on the server, then everything it left on this phone. Returns false on failure. */
    // ---------- profile (#17) ----------

    /** Saves a unique username for this account and mirrors it in the synced settings. */
    override suspend fun saveUsername(raw: String): UsernameResult {
        val name = normalizeUsername(raw) ?: return UsernameResult.Invalid
        val s = validSession() ?: return UsernameResult.Error
        return try {
            api.setUsername(s.accessToken, s.userId, s.space, name)
            patchSetting("username", JsonPrimitive(name)); sync()
            UsernameResult.Saved
        } catch (e: ApiException) {
            when {
                e.code == "23505" || e.status == 409 -> UsernameResult.Taken
                e.code == "23514" -> UsernameResult.Reserved
                else -> UsernameResult.Error
            }
        } catch (e: java.io.IOException) {
            UsernameResult.Error
        }
    }

    /** Uploads an already resized photo and points the settings at it; returns the new reference. */
    override suspend fun saveAvatar(bytes: ByteArray, mime: String): String? {
        val s = validSession() ?: return null
        val path = "${s.userId}/${s.space}.webp"
        return runCatching {
            api.uploadAvatar(s.accessToken, path, bytes, mime)
            val ref = "$path#${System.currentTimeMillis()}"
            patchSetting("avatar", JsonPrimitive(ref)); sync()
            ref
        }.getOrNull()
    }

    override suspend fun removeAvatar(): Boolean {
        val s = validSession() ?: return false
        return runCatching {
            api.removeAvatar(s.accessToken, "${s.userId}/${s.space}.webp")
            patchSetting("avatar", JsonPrimitive("")); sync()
        }.isSuccess
    }

    override suspend fun downloadAvatar(path: String): ByteArray? {
        val s = validSession() ?: return null
        return runCatching { api.downloadAvatar(s.accessToken, path) }.getOrNull()
    }

    private suspend fun patchSetting(key: String, value: JsonPrimitive) {
        val current = get(com.jdswe.estudio.domain.SETTINGS_ID)?.data ?: JsonObject(emptyMap())
        put("setting", JsonObject(current + (key to value)), com.jdswe.estudio.domain.SETTINGS_ID)
    }

    override suspend fun deleteAccount(): Boolean = mutex.withLock {
        val s = validSession() ?: return@withLock false
        try {
            api.deleteAccount(s.accessToken, s.space)
        } catch (e: Exception) {
            return@withLock false
        }
        dao.clear()
        sessions.clear()
        _state.value = SyncState.Idle
        true
    }

    private suspend fun keep(r: AuthResponse, method: String? = null) {
        val name = r.user.metadata?.get("name")?.jsonPrimitive?.contentOrNull.orEmpty()
        val prev = sessions.current()?.takeIf { it.userId == r.user.id }
        val app = r.user.appMetadata
        val resolved = signInMethod(method, prev?.method, app?.get("provider")?.jsonPrimitive?.contentOrNull)
        val linked = (app?.get("providers") as? kotlinx.serialization.json.JsonArray)
            ?.mapNotNull { it.jsonPrimitive.contentOrNull }?.takeIf { it.isNotEmpty() }
            ?: prev?.providers?.takeIf { it.isNotEmpty() } ?: listOf(resolved)
        sessions.save(
            Session(r.accessToken, r.refreshToken, System.currentTimeMillis() + r.expiresIn * 1000, r.user.id, r.user.email.orEmpty(), name, resolved, linked),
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
                    sessions.requireSignIn(accountKey(s.userId, s.space))
                }
            }
            _state.value = SyncState.Error
            null
        }
    }

    // ---------- sync ----------

    override suspend fun sync(): Boolean = mutex.withLock { syncLocked() }

    private suspend fun syncLocked(): Boolean {
        _state.value = SyncState.Running
        return try {
            val s = validSession() ?: return false
            // One item the server can't take stays pending without holding back the rest, and the
            // download below still runs, so other devices' changes arrive (#243).
            val (fits, tooBig) = dao.dirty().partition { it.data.length <= MAX_ITEM_CHARS }
            val sent = pushInParts(fits.map { ItemRow(it.id, s.userId, it.kind, parse(it.data), it.deleted, it.updatedAt, s.space) }) {
                api.push(s.accessToken, it)
            }
            sent.forEach { dao.markCleanOne(it.id, it.updatedAt) }
            val stuck = tooBig.isNotEmpty() || sent.size < fits.size

            val last = sessions.lastPull()
            // Look back 10 minutes like the web, to tolerate clock skew between devices.
            val since = Instant.parse(normalize(last)).minusSeconds(600).toString()
            val rows = api.pull(s.accessToken, since, s.space)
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
            _state.value = if (stuck) SyncState.Error else SyncState.Ok
            !stuck
        } catch (e: java.io.IOException) {
            _state.value = SyncState.Offline; false
        } catch (e: Exception) {
            _state.value = SyncState.Error; false
        }
    }


    // ---------- Bit ----------

    override suspend fun list(kind: String): List<Item> = dao.byKind(kind).map { it.toItem() }

    /** Sends the conversation to the same `bit` function as the web. */
    override suspend fun bit(messages: List<JsonObject>): JsonObject = mutex.withLock {
        val s = validSession() ?: return@withLock buildJsonObject { put("error", "unauthorized") }
        api.bit(
            s.accessToken,
            buildJsonObject {
                put("provider", "groq")
                put("messages", JsonArray(messages))
            },
        )
    }

    /** Runs one tool call Bit asked for against the local database; call [sync] afterwards. */
    override suspend fun applyTool(name: String, input: JsonObject): ToolResult = runCatching {
        suspend fun projectId(projectName: String, create: Boolean): String {
            if (projectName.isBlank()) return ""
            list("project").firstOrNull { it.data.field("name").equals(projectName, true) }?.let { return it.id }
            if (!create) return ""
            return put("project", buildJsonObject { put("name", projectName); put("desc", ""); put("color", "#7c6cff") }) ?: ""
        }
        suspend fun folderId(path: String): String? {
            var parent = ""
            var last: String? = null
            path.split("/").map { it.trim() }.filter { it.isNotEmpty() }.forEach { seg ->
                val found = list("folder").firstOrNull { it.data.field("name") == seg && it.data.field("parent") == parent }
                val id = found?.id ?: put("folder", buildJsonObject { put("name", seg); put("parent", parent) })
                if (id == null) return@forEach
                parent = id; last = id
            }
            return last
        }
        when (name) {
            "create_task" -> {
                val title = input.field("title")
                if (title.isEmpty()) return@runCatching ToolResult(false, "title is required")
                val id = put("task", buildJsonObject {
                    put("title", title); put("subject", input.field("subject"))
                    put("due", if (DATE.matches(input.field("due"))) input.field("due") else "")
                    put("time", if (TIME.matches(input.field("time"))) input.field("time") else "")
                    put("prio", input["priority"]?.jsonPrimitive?.intOrNull ?: 2)
                    put("notes", input.field("notes"))
                    put("project", projectId(input.field("project"), true))
                    put("status", if (input.field("status") == "doing") "doing" else "todo")
                    put("done", false); put("doneAt", "")
                })
                ToolResult(true, "created task id=$id")
            }
            "update_task", "complete_task" -> {
                val id = input.field("id")
                val cur = get(id)?.takeIf { it.kind == "task" } ?: return@runCatching ToolResult(false, "no task with that id")
                val ch = mutableMapOf<String, JsonElement>()
                if (name == "complete_task" || input.field("status") == "done") {
                    ch["done"] = JsonPrimitive(true); ch["status"] = JsonPrimitive("done"); ch["doneAt"] = JsonPrimitive(Instant.now().toString())
                } else if (input.field("status").isNotEmpty()) {
                    ch["status"] = JsonPrimitive(input.field("status")); ch["done"] = JsonPrimitive(false); ch["doneAt"] = JsonPrimitive("")
                }
                if (input.field("title").isNotEmpty()) ch["title"] = JsonPrimitive(input.field("title"))
                if (input.containsKey("due")) ch["due"] = JsonPrimitive(if (DATE.matches(input.field("due"))) input.field("due") else "")
                if (input.containsKey("time")) ch["time"] = JsonPrimitive(if (TIME.matches(input.field("time"))) input.field("time") else "")
                if (input.containsKey("subject")) ch["subject"] = JsonPrimitive(input.field("subject"))
                if (input["priority"]?.jsonPrimitive?.intOrNull != null) ch["prio"] = JsonPrimitive(input["priority"]!!.jsonPrimitive.intOrNull)
                if (input.containsKey("project")) ch["project"] = JsonPrimitive(projectId(input.field("project"), true))
                if (input.containsKey("notes")) ch["notes"] = JsonPrimitive(input.field("notes"))
                patch(cur.id, ch)
                ToolResult(true, "updated task id=${cur.id}")
            }
            "create_event" -> {
                val title = input.field("title")
                if (title.isEmpty() || !DATE.matches(input.field("date")) || !TIME.matches(input.field("start"))) {
                    return@runCatching ToolResult(false, "title, date (YYYY-MM-DD) and start (HH:MM) are required")
                }
                val start = LocalTime.parse(input.field("start"))
                val endText = if (TIME.matches(input.field("end")) && LocalTime.parse(input.field("end")).isAfter(start)) input.field("end")
                else start.plusMinutes(60).toString().take(5)
                val type = input.field("type").takeIf { it in setOf("meeting", "study", "busy", "personal") } ?: "study"
                val id = put("event", buildJsonObject {
                    put("title", title); put("type", type); put("date", input.field("date"))
                    put("start", input.field("start")); put("end", endText)
                    put("color", if (type == "meeting") "#f59e0b" else "#7c6cff")
                    put("notes", input.field("notes"))
                    put("link", if (input.field("link").startsWith("http")) input.field("link") else "")
                })
                ToolResult(true, "created event id=$id")
            }
            "create_project" -> {
                val projectName = input.field("name")
                if (projectName.isEmpty()) return@runCatching ToolResult(false, "name is required")
                val id = projectId(projectName, true)
                if (input.field("description").isNotEmpty()) patch(id, mapOf("desc" to JsonPrimitive(input.field("description"))))
                ToolResult(true, "project id=$id")
            }
            "create_note" -> {
                val title = input.field("title")
                if (title.isEmpty()) return@runCatching ToolResult(false, "title is required")
                val id = put("note", buildJsonObject {
                    put("title", title); put("body", input.field("body"))
                    put("folder", folderId(input.field("folder")) ?: "")
                    put("project", projectId(input.field("project"), false))
                    put("pinned", false)
                })
                ToolResult(true, "created note id=$id")
            }
            "create_folder" -> {
                if (input.field("path").isEmpty()) return@runCatching ToolResult(false, "path is required")
                val id = folderId(input.field("path")) ?: return@runCatching ToolResult(false, "could not create the folder")
                ToolResult(true, "folder id=$id")
            }
            "create_diagram" -> {
                val title = input.field("title")
                if (title.isEmpty()) return@runCatching ToolResult(false, "title is required")
                val id = put("diagram", buildJsonObject {
                    put("title", title); put("code", input.field("code")); put("type", input.field("type"))
                    put("folder", folderId(input.field("folder")) ?: "")
                    put("project", projectId(input.field("project"), false))
                })
                ToolResult(true, "created diagram id=$id")
            }
            "read_note" -> {
                val item = get(input.field("id")) ?: return@runCatching ToolResult(false, "no note with that id")
                ToolResult(true, item.data.field("body").ifEmpty { item.data.field("code") })
            }
            "update_note" -> {
                val item = get(input.field("id")) ?: return@runCatching ToolResult(false, "no note with that id")
                val ch = mutableMapOf<String, JsonElement>()
                if (input.field("title").isNotEmpty()) ch["title"] = JsonPrimitive(input.field("title"))
                if (input.containsKey("body")) ch["body"] = JsonPrimitive(input.field("body"))
                patch(item.id, ch)
                ToolResult(true, "updated note id=${item.id}")
            }
            else -> ToolResult(false, "unknown tool $name")
        }
    }.getOrElse { ToolResult(false, it.message ?: "error") }

    private val DATE = Regex("""^\d{4}-\d{2}-\d{2}$""")
    private val TIME = Regex("""^\d{2}:\d{2}$""")

    private fun JsonObject.field(k: String): String = this[k]?.jsonPrimitive?.contentOrNull?.trim().orEmpty()

    private fun ItemEntity.toItem() = Item(id, kind, parse(data), updatedAt)
    private fun parse(s: String): JsonObject = runCatching { json.parseToJsonElement(s).jsonObject }.getOrDefault(JsonObject(emptyMap()))

    companion object {
        /** Must match the intent-filter in AndroidManifest.xml and the Supabase allow-list. */
        const val OAUTH_REDIRECT = "estudio://login-callback"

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

/** The method this session started with wins; a refresh keeps the previous one. */
internal fun signInMethod(started: String?, previous: String?, accountDefault: String?): String =
    started?.ifBlank { null } ?: previous?.ifBlank { null } ?: accountDefault?.ifBlank { null } ?: "email"

/** Email, Google and GitHub are separate accounts even when Supabase links them into one user. */
internal fun accountKey(userId: String, space: String) = "$userId:$space"

/** Same rule as the database: 3 to 20 of a-z, 0-9 and _. */
internal val USERNAME = Regex("^[a-z0-9_]{3,20}$")

/** "@Ana_1 " becomes "ana_1"; null when the result breaks the rule. Reserved names are left to the server. */
internal fun normalizeUsername(raw: String): String? = raw.trim().removePrefix("@").lowercase().takeIf { USERNAME.matches(it) }
