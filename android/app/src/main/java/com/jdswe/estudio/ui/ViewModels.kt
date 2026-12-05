package com.jdswe.estudio.ui

import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import com.jdswe.estudio.data.FocusController
import com.jdswe.estudio.data.PendingAccountEditsException
import com.jdswe.estudio.data.Repository
import com.jdswe.estudio.data.SyncState
import com.jdswe.estudio.data.remote.ApiException
import com.jdswe.estudio.domain.FocusMode
import com.jdswe.estudio.domain.FocusSession
import com.jdswe.estudio.domain.Habit
import com.jdswe.estudio.domain.SETTINGS_ID
import com.jdswe.estudio.domain.Settings
import com.jdswe.estudio.domain.Task
import com.jdswe.estudio.domain.toHabit
import com.jdswe.estudio.domain.toEvent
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

enum class AuthMode { SignIn, SignUp, Recover }
enum class AuthError { Name, Email, Password, WeakPassword, Credentials, Network, PendingEdits, RateLimit, ConfirmEmail, Unknown }
enum class AuthNotice { Confirmation, Recovery }

internal fun validateAuth(mode: AuthMode, name: String, email: String, password: String): AuthError? = when {
    mode == AuthMode.SignUp && name.trim().length > 40 -> AuthError.Name
    !email.trim().matches(EMAIL) -> AuthError.Email
    mode != AuthMode.Recover && password.isEmpty() -> AuthError.Password
    mode == AuthMode.SignUp && password.length < 8 -> AuthError.WeakPassword
    else -> null
}

private val EMAIL = Regex("""[^@\s]+@[^@\s.]+(?:\.[^@\s.]+)+""")

data class AuthState(
    val mode: AuthMode = AuthMode.SignIn,
    val busy: Boolean = false,
    val error: AuthError? = null,
    val notice: AuthNotice? = null,
)

class AuthViewModel(private val repo: Repository) : ViewModel() {
    private val _state = MutableStateFlow(AuthState())
    val state = _state.asStateFlow()

    fun select(mode: AuthMode) {
        if (!_state.value.busy) _state.value = AuthState(mode)
    }

    fun edit() {
        if (_state.value.error != null) _state.value = _state.value.copy(error = null)
    }

    fun submit(name: String, email: String, password: String) {
        val form = _state.value
        if (form.busy || form.notice != null) return
        val error = validateAuth(form.mode, name, email, password)
        if (error != null) {
            _state.value = form.copy(error = error)
            return
        }
        _state.value = form.copy(busy = true, error = null)
        viewModelScope.launch {
            try {
                val notice = when (form.mode) {
                    AuthMode.SignIn -> { repo.signIn(email, password); null }
                    AuthMode.SignUp -> if (repo.signUp(email, password, name)) null else AuthNotice.Confirmation
                    AuthMode.Recover -> { repo.recover(email); AuthNotice.Recovery }
                }
                if (notice == null) kotlinx.coroutines.delay(700)
                _state.value = form.copy(error = null, notice = notice)
            } catch (e: kotlinx.coroutines.CancellationException) {
                throw e
            } catch (e: Exception) {
                val reason = when (e) {
                    is PendingAccountEditsException -> AuthError.PendingEdits
                    is java.io.IOException -> AuthError.Network
                    is ApiException -> when {
                        e.status == 429 -> AuthError.RateLimit
                        e.code == "email_not_confirmed" -> AuthError.ConfirmEmail
                        e.code == "weak_password" -> AuthError.WeakPassword
                        e.code == "email_address_invalid" -> AuthError.Email
                        form.mode == AuthMode.SignIn && e.status in listOf(400, 401) -> AuthError.Credentials
                        else -> AuthError.Unknown
                    }
                    else -> AuthError.Unknown
                }
                _state.value = form.copy(error = reason)
            }
        }
    }
}

/** Everything the signed-in screens read, plus the write actions they need. */
class MainViewModel(private val repo: Repository) : ViewModel() {    private fun <T> stateOf(flow: kotlinx.coroutines.flow.Flow<T>, initial: T): StateFlow<T> =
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

/** The pomodoro screen: the shared timer plus the data it shows. */
class FocusViewModel(repo: Repository, private val focus: FocusController) : ViewModel() {
    private fun <T> stateOf(flow: Flow<T>, initial: T): StateFlow<T> =
        flow.stateIn(viewModelScope, SharingStarted.WhileSubscribed(5_000), initial)

    val tasks = stateOf(repo.observe("task").map { l -> l.map { it.toTask() }.filter { !it.done } }, emptyList())
    val sessions = stateOf(repo.observe("session").map { l -> l.map { it.toSession() } }, emptyList())
    val settings = stateOf(repo.observe("setting").map { l -> l.firstOrNull { it.id == SETTINGS_ID }.toSettings() }, Settings())
    val timer = focus.state

    fun start() = focus.start(settings.value.focus)
    fun pause() = focus.pause()
    fun reset() = focus.reset()
    fun selectMode(mode: FocusMode) = focus.selectMode(mode)
    fun selectTask(id: String) = focus.selectTask(id)
}

/** The calendar screen: weekly classes, one-off events and the visible day range. */
class CalendarViewModel(repo: Repository) : ViewModel() {
    private fun <T> stateOf(flow: Flow<T>, initial: T): StateFlow<T> =
        flow.stateIn(viewModelScope, SharingStarted.WhileSubscribed(5_000), initial)

    val classes = stateOf(repo.observe("class").map { l -> l.mapNotNull { it.toWeeklyClass() } }, emptyList())
    val events = stateOf(repo.observe("event").map { l -> l.map { it.toEvent() } }, emptyList())
    val settings = stateOf(repo.observe("setting").map { l -> l.firstOrNull { it.id == SETTINGS_ID }.toSettings() }, Settings())
}
