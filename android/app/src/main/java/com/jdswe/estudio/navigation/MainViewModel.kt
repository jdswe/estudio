package com.jdswe.estudio.navigation

import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import com.jdswe.estudio.data.Repository
import com.jdswe.estudio.data.SyncState
import com.jdswe.estudio.domain.FocusSession
import com.jdswe.estudio.domain.Habit
import com.jdswe.estudio.domain.SETTINGS_ID
import com.jdswe.estudio.domain.Settings
import com.jdswe.estudio.domain.Task
import com.jdswe.estudio.domain.toHabit
import com.jdswe.estudio.domain.toWeeklyClass
import com.jdswe.estudio.domain.toSession
import com.jdswe.estudio.domain.toSettings
import com.jdswe.estudio.domain.toWeeklyClass
import com.jdswe.estudio.domain.toTask
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.SharingStarted
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.map
import kotlinx.coroutines.flow.stateIn
import kotlinx.coroutines.launch
import kotlinx.serialization.json.JsonObject
import kotlinx.serialization.json.JsonPrimitive
import kotlinx.serialization.json.buildJsonObject
import kotlinx.serialization.json.jsonObject
import kotlinx.serialization.json.put
import java.time.Instant
import java.time.LocalDate

/** Everything the signed-in screens read, plus the write actions they need. */
class MainViewModel(
    private val repo: Repository,
    private val signOutAction: suspend () -> Boolean,
    private val deleteAccountAction: suspend () -> Boolean = { false },
    private val avatars: com.jdswe.estudio.data.AvatarCache? = null,
) : ViewModel() {
    private fun <T> stateOf(flow: Flow<T>, initial: T): StateFlow<T> =
        flow.stateIn(viewModelScope, SharingStarted.WhileSubscribed(5_000), initial)

    val classes = stateOf(repo.observe("class").map { rows -> rows.mapNotNull { it.toWeeklyClass() } }, emptyList())
    val tasks: StateFlow<List<Task>> = stateOf(repo.observe("task").map { l -> l.map { it.toTask() } }, emptyList())
    val habits: StateFlow<List<Habit>> = stateOf(repo.observe("habit").map { l -> l.map { it.toHabit() }.sortedBy { it.order } }, emptyList())
    val sessions: StateFlow<List<FocusSession>> = stateOf(repo.observe("session").map { l -> l.map { it.toSession() } }, emptyList())
    val settings: StateFlow<Settings> = stateOf(repo.observe("setting").map { l -> l.firstOrNull { it.id == SETTINGS_ID }.toSettings() }, Settings())
    val session = stateOf(repo.session, null)
    val syncState: StateFlow<SyncState> = repo.syncState

    init { sync() }

    fun sync() = viewModelScope.launch { repo.sync() }

    private fun afterWrite() { sync() }

    // ---------- profile (#17) ----------
    private val _profileBusy = MutableStateFlow(false)
    val profileBusy: StateFlow<Boolean> = _profileBusy
    private val _usernameResult = MutableStateFlow<com.jdswe.estudio.data.UsernameResult?>(null)
    val usernameResult: StateFlow<com.jdswe.estudio.data.UsernameResult?> = _usernameResult

    fun saveUsername(raw: String) = viewModelScope.launch {
        _profileBusy.value = true
        _usernameResult.value = repo.saveUsername(raw)
        _profileBusy.value = false
    }

    fun clearUsernameResult() { _usernameResult.value = null }

    /** [bytes] is the already resized WebP; returns false when the upload failed. */
    suspend fun savePhoto(bytes: ByteArray): Boolean {
        _profileBusy.value = true
        try {
            val ref = repo.saveAvatar(bytes, "image/webp") ?: return false
            avatars?.put(ref, bytes)
            return true
        } finally { _profileBusy.value = false }
    }

    suspend fun removePhoto(): Boolean {
        _profileBusy.value = true
        try { return repo.removeAvatar() } finally { _profileBusy.value = false }
    }

    fun setProfileBackground(background: String) = viewModelScope.launch {
        val current = repo.get(SETTINGS_ID)?.data ?: JsonObject(emptyMap())
        val updated = JsonObject(current + ("profileBackground" to JsonPrimitive(background)))
        repo.put("setting", updated, SETTINGS_ID)
        afterWrite()
    }

    fun saveTask(id: String?, title: String, subject: String, due: LocalDate?, prio: Int, notes: String) = viewModelScope.launch {
        val base = id?.let { repo.get(it)?.data } ?: buildJsonObject {
            put("time", ""); put("done", false); put("project", ""); put("status", "todo")
        }
        val data = JsonObject(
            base + mapOf(
                "title" to JsonPrimitive(title.trim()),
                "subject" to JsonPrimitive(subject.trim()),
                "due" to JsonPrimitive(due?.toString() ?: ""),
                "prio" to JsonPrimitive(prio),
                "notes" to JsonPrimitive(notes.trim()),
            ),
        )
        repo.put("task", data, id); afterWrite()
    }

    fun toggleTask(t: Task) = viewModelScope.launch {
        val done = !t.done
        repo.patch(t.id, mapOf(
            "done" to JsonPrimitive(done),
            "status" to JsonPrimitive(if (done) "done" else "todo"),
            "doneAt" to JsonPrimitive(if (done) Instant.now().toString() else ""),
        ))
        afterWrite()
    }

    fun deleteTask(id: String) = viewModelScope.launch { repo.remove(id); afterWrite() }

    fun toggleHabitDay(h: Habit, day: LocalDate) = viewModelScope.launch {
        val item = repo.get(h.id) ?: return@launch
        val log = runCatching { item.data["log"]?.jsonObject }.getOrNull() ?: JsonObject(emptyMap())
        val key = day.toString()
        val next = if (day in h.log) log - key else log + (key to JsonPrimitive(true))
        repo.patch(h.id, mapOf("log" to JsonObject(next))); afterWrite()
    }

    fun saveHabit(id: String?, name: String, icon: String) = viewModelScope.launch {
        val base = id?.let { repo.get(it)?.data } ?: buildJsonObject { put("log", JsonObject(emptyMap())); put("order", habits.value.size) }
        repo.put("habit", JsonObject(base + mapOf("name" to JsonPrimitive(name.trim()), "icon" to JsonPrimitive(icon))), id); afterWrite()
    }

    fun deleteHabit(id: String) = viewModelScope.launch { repo.remove(id); afterWrite() }

    private val _signOutBlocked = MutableStateFlow(false)
    val signOutBlocked = _signOutBlocked.asStateFlow()

    fun signOut() = viewModelScope.launch {
        _signOutBlocked.value = !signOutAction()
    }

    private val _deleting = MutableStateFlow(DeleteState.Idle)
    val deleting = _deleting.asStateFlow()

    fun deleteAccount() = viewModelScope.launch {
        _deleting.value = DeleteState.Running
        _deleting.value = if (deleteAccountAction()) DeleteState.Idle else DeleteState.Failed
    }
}

enum class DeleteState { Idle, Running, Failed }
