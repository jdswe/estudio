package com.jdswe.estudio.ui

import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import com.jdswe.estudio.data.PendingAccountEditsException
import com.jdswe.estudio.data.Repository
import com.jdswe.estudio.data.SyncState
import com.jdswe.estudio.data.remote.ApiException
import com.jdswe.estudio.domain.FocusSession
import com.jdswe.estudio.domain.Habit
import com.jdswe.estudio.domain.SETTINGS_ID
import com.jdswe.estudio.domain.Settings
import com.jdswe.estudio.domain.Task
import com.jdswe.estudio.domain.toHabit
import com.jdswe.estudio.domain.toSession
import com.jdswe.estudio.domain.toSettings
import com.jdswe.estudio.domain.toWeeklyClass
import com.jdswe.estudio.domain.toTask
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

/** Errors the login screen knows how to explain. */
enum class AuthError { WrongCredentials, Network, PendingEdits, Unknown }

class AuthViewModel(private val repo: Repository) : ViewModel() {
    private val _busy = MutableStateFlow(false)
    val busy = _busy.asStateFlow()
    private val _error = MutableStateFlow<AuthError?>(null)
    val error = _error.asStateFlow()

    fun signIn(email: String, password: String) {
        if (_busy.value) return
        viewModelScope.launch {
            _busy.value = true; _error.value = null
            try {
                repo.signIn(email, password)
            } catch (e: PendingAccountEditsException) {
                _error.value = AuthError.PendingEdits
            } catch (e: ApiException) {
                _error.value = if (e.status == 400 || e.status == 401) AuthError.WrongCredentials else AuthError.Unknown
            } catch (e: java.io.IOException) {
                _error.value = AuthError.Network
            } catch (e: Exception) {
                _error.value = AuthError.Unknown
            } finally {
                _busy.value = false
            }
        }
    }
}

/** Everything the signed-in screens read, plus the write actions they need. */
class MainViewModel(private val repo: Repository) : ViewModel() {
    private fun <T> stateOf(flow: kotlinx.coroutines.flow.Flow<T>, initial: T): StateFlow<T> =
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
        _signOutBlocked.value = !repo.signOut()
    }
}
