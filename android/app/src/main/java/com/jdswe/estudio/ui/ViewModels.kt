package com.jdswe.estudio.ui

import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import com.jdswe.estudio.R
import com.jdswe.estudio.data.BitChatStore
import com.jdswe.estudio.data.ChatMessage
import com.jdswe.estudio.data.FocusController
import com.jdswe.estudio.data.PendingAccountEditsException
import com.jdswe.estudio.data.Repository
import com.jdswe.estudio.data.SyncState
import com.jdswe.estudio.data.remote.ApiException
import com.jdswe.estudio.domain.FocusMode
import com.jdswe.estudio.domain.FocusSession
import com.jdswe.estudio.domain.parseBitReply
import com.jdswe.estudio.domain.toolResultJson
import com.jdswe.estudio.domain.Habit
import com.jdswe.estudio.domain.SETTINGS_ID
import com.jdswe.estudio.domain.Settings
import com.jdswe.estudio.domain.Task
import com.jdswe.estudio.domain.toHabit
import com.jdswe.estudio.domain.toEvent
import com.jdswe.estudio.domain.toFolder
import com.jdswe.estudio.domain.toNote
import com.jdswe.estudio.domain.toProject
import com.jdswe.estudio.domain.toWeeklyClass
import com.jdswe.estudio.domain.toSession
import com.jdswe.estudio.domain.toSettings
import com.jdswe.estudio.domain.toWeeklyClass
import com.jdswe.estudio.domain.toTask
import com.jdswe.estudio.domain.parseNotebookPages
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.combine
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.SharingStarted
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.map
import kotlinx.coroutines.flow.stateIn
import kotlinx.coroutines.launch
import kotlinx.serialization.json.JsonArray
import kotlinx.serialization.json.Json
import kotlinx.serialization.json.JsonObject
import kotlinx.serialization.json.JsonPrimitive
import kotlinx.serialization.json.buildJsonArray
import kotlinx.serialization.json.buildJsonObject
import kotlinx.serialization.json.contentOrNull
import kotlinx.serialization.json.intOrNull
import kotlinx.serialization.json.jsonObject
import kotlinx.serialization.json.jsonPrimitive
import kotlinx.serialization.json.put
import java.time.Instant
import java.time.LocalDate
import java.time.LocalDateTime
import java.util.Locale

enum class AuthMode { SignIn, SignUp, Recover }
enum class AuthError { Name, Email, Password, WeakPassword, Credentials, Network, PendingEdits, RateLimit, ConfirmEmail, Provider, EmailTaken, Unknown }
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
    /** OAuth providers enabled in the Supabase project, e.g. `google`, `github`. */
    val providers: Set<String> = emptySet(),
)

class AuthViewModel(private val repo: Repository) : ViewModel() {
    private val _state = MutableStateFlow(AuthState())
    val state = _state.asStateFlow()

    init {
        viewModelScope.launch {
            val enabled = repo.enabledProviders()
            _state.value = _state.value.copy(providers = enabled)
        }
    }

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
                    is com.jdswe.estudio.data.remote.EmailTakenException -> AuthError.EmailTaken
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

    /** Opens the provider in the browser; [open] gets the authorize URL. */
    fun oauth(provider: String, open: (String) -> Unit) {
        if (_state.value.busy) return
        _state.value = _state.value.copy(busy = true, error = null)
        viewModelScope.launch {
            try {
                val url = repo.startOAuth(provider)
                open(url)
                _state.value = _state.value.copy(busy = false)
            } catch (e: kotlinx.coroutines.CancellationException) {
                throw e
            } catch (e: Exception) {
                _state.value = _state.value.copy(busy = false, error = AuthError.Provider)
            }
        }
    }

    /** Handles the deep-link result: cancel stays silent, any other failure shows the generic error. */
    fun oauthCallback(code: String?, error: String?) {
        if (_state.value.busy) return
        if (error != null) {
            val cancelled = error.contains("access_denied", true) || error.contains("cancel", true)
            _state.value = _state.value.copy(error = if (cancelled) null else AuthError.Provider)
            return
        }
        if (code == null) return
        _state.value = _state.value.copy(busy = true, error = null)
        viewModelScope.launch {
            try {
                repo.completeOAuth(code)
                kotlinx.coroutines.delay(700)
                _state.value = _state.value.copy(busy = false)
            } catch (e: kotlinx.coroutines.CancellationException) {
                throw e
            } catch (e: Exception) {
                _state.value = _state.value.copy(busy = false, error = AuthError.Provider)
            }
        }
    }
}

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

/** Bit chat: the same `bit` Edge Function as the web, with its tool calls applied on the device. */
class BitViewModel(private val repo: Repository, private val store: BitChatStore) : ViewModel() {
    private fun <T> stateOf(flow: Flow<T>, initial: T): StateFlow<T> =
        flow.stateIn(viewModelScope, SharingStarted.Eagerly, initial)

    private val _messages = MutableStateFlow(store.load())
    val messages = _messages.asStateFlow()
    private val _busy = MutableStateFlow(false)
    val busy = _busy.asStateFlow()
    private val _error = MutableStateFlow<Int?>(null)
    val error = _error.asStateFlow()

    private val history = mutableListOf<JsonObject>()

    init {
        // Another device changed the chat (#36): show it and continue from it.
        viewModelScope.launch {
            repo.observe("chat").collect { items ->
                val item = items.firstOrNull { it.id == com.jdswe.estudio.domain.CHAT_ID } ?: return@collect
                val by = item.data["by"]?.jsonPrimitive?.contentOrNull
                if (by == store.device || item.updatedAt == store.seen || _busy.value) return@collect
                _messages.value = com.jdswe.estudio.domain.ChatSync.messages(item.data)
                history.clear()
                store.save(_messages.value)
                store.seen = item.updatedAt
            }
        }
    }

    private suspend fun publish() {
        repo.put("chat", com.jdswe.estudio.domain.ChatSync.data(_messages.value, store.device), com.jdswe.estudio.domain.CHAT_ID)
    }
    private val tasks = stateOf(repo.observe("task").map { l -> l.map { it.toTask() } }, emptyList())
    private val classes = stateOf(repo.observe("class").map { l -> l.mapNotNull { it.toWeeklyClass() } }, emptyList())
    private val projects = stateOf(repo.observe("project").map { l -> l.map { it.data } }, emptyList())
    private val notes = stateOf(repo.observe("note").map { l -> l.map { it } }, emptyList())
    private val settings = stateOf(repo.observe("setting").map { l -> l.firstOrNull { it.id == SETTINGS_ID }.toSettings() }, Settings())

    private fun JsonObject.text(k: String): String = this[k]?.jsonPrimitive?.contentOrNull.orEmpty()

    /** Short version of the web's context so Bit knows the date, the user and the item ids. */
    private fun context(): String {
        val now = LocalDateTime.now()
        val out = StringBuilder("Today: ${LocalDate.now()} (${now.dayOfWeek}), time ${"%02d:%02d".format(now.hour, now.minute)}, time zone ${java.util.TimeZone.getDefault().id}. App language: ${Locale.getDefault().language}. Mode: student.")
        val first = settings.value.name.trim().split(Regex("\\s+")).firstOrNull().orEmpty()
        if (first.isNotEmpty()) out.append(" The user is called $first: call them that.")
        val open = tasks.value.filter { !it.done }
        out.append("\nOpen tasks (${open.size}):")
        open.take(120).forEach { t ->
            out.append("\n- id=${t.id} | ${t.title}")
            t.due?.let { out.append(" | due $it") }
            if (t.subject.isNotEmpty()) out.append(" | subject ${t.subject}")
            out.append(" | prio ${t.prio}")
        }
        if (classes.value.isNotEmpty()) {
            out.append("\nWeekly classes:")
            classes.value.forEach { c -> out.append("\n- ${c.weekday} ${c.start}${c.end?.let { "-$it" }.orEmpty()} ${c.name}${if (c.room.isNotEmpty()) " (${c.room})" else ""}") }
        }
        if (projects.value.isNotEmpty()) out.append("\nProjects: " + projects.value.joinToString("; ") { it.text("name") })
        if (notes.value.isNotEmpty()) {
            out.append("\nNotes (id | title):")
            notes.value.take(60).forEach { n -> out.append("\n- id=${n.id} | ${n.data.text("title")}") }
        }
        return out.toString()
    }

    private fun refreshContext() {
        val content = history.firstOrNull()?.get("content") as? JsonArray ?: return
        val first = content.firstOrNull() as? JsonObject ?: return
        if (first["type"]?.jsonPrimitive?.contentOrNull != "text") return
        history[0] = buildJsonObject {
            put("role", "user")
            put("content", buildJsonArray {
                add(buildJsonObject { put("type", "text"); put("text", context()) })
                content.drop(1).forEach { add(it) }
            })
        }
    }

    fun send(text: String) {
        val t = text.trim()
        if (t.isEmpty() || _busy.value) return
        viewModelScope.launch {
            _busy.value = true; _error.value = null
            try {
                if (history.isEmpty()) history += com.jdswe.estudio.domain.ChatSync.history(_messages.value, context())
                refreshContext()
                history += buildJsonObject {
                    put("role", "user")
                    put("content", buildJsonArray {
                        if (history.isEmpty()) add(buildJsonObject { put("type", "text"); put("text", context()) })
                        add(buildJsonObject { put("type", "text"); put("text", t) })
                    })
                }
                add(ChatMessage("user", t))
                var rounds = 0
                while (rounds++ < 6) {
                    val raw = repo.bit(history)
                    val err = raw["error"]?.jsonPrimitive?.contentOrNull
                    if (err != null || raw["content"] == null) {
                        _error.value = errorRes(err, raw["_status"]?.jsonPrimitive?.intOrNull)
                        break
                    }
                    val reply = parseBitReply(raw)
                    raw["content"]?.let { c -> history += buildJsonObject { put("role", "assistant"); put("content", c) } }
                    if (reply.refusal) { add(ChatMessage("assistant", "", local = true, res = R.string.bit_refusal)); break }
                    if (reply.text.isNotBlank()) add(ChatMessage("assistant", reply.text))
                    if (reply.tools.isEmpty()) break
                    val results = reply.tools.map { use ->
                        val r = repo.applyTool(use.name, use.input)
                        toolResultJson(use.id, r.msg, !r.ok)
                    }
                    history += buildJsonObject { put("role", "user"); put("content", JsonArray(results)) }
                }
                publish()
                repo.sync()
            } catch (e: java.io.IOException) {
                _error.value = R.string.err_network
            } catch (e: ApiException) {
                _error.value = if (e.status == 401) R.string.bit_err_auth else R.string.err_unknown
            } catch (e: Exception) {
                _error.value = R.string.err_unknown
            } finally {
                _busy.value = false
                store.save(_messages.value)
            }
        }
    }

    fun clear() {
        history.clear(); _messages.value = emptyList(); _error.value = null; store.save(emptyList())
        viewModelScope.launch { publish(); repo.sync() } // clears it on the other devices too
    }

    private fun errorRes(error: String?, status: Int?): Int = when {
        error == "missing_key" -> R.string.bit_err_key
        error == "rate_limited" -> R.string.bit_err_rate
        error == "unauthorized" || status == 401 -> R.string.bit_err_auth
        error == "too_long" -> R.string.bit_err_long
        status == 404 -> R.string.bit_err_deploy
        else -> R.string.bit_err
    }

    private fun add(msg: ChatMessage) { _messages.value = _messages.value + msg }
}

/** Files: folders, documents and a simple note editor, all offline first. */
class FilesViewModel(private val repo: Repository) : ViewModel() {
    private fun <T> stateOf(flow: Flow<T>, initial: T): StateFlow<T> =
        flow.stateIn(viewModelScope, SharingStarted.WhileSubscribed(5_000), initial)

    val folders = stateOf(repo.observe("folder").map { l -> l.map { it.toFolder() }.sortedBy { it.name.lowercase() } }, emptyList())
    val docs = stateOf(
        combine(repo.observe("note"), repo.observe("board"), repo.observe("diagram"), repo.observe("notebook")) { a, b, c, d ->
            (a + b + c + d).map { it.toNote() }.sortedByDescending { it.updatedAt }
        },
        emptyList(),
    )

    private val _openId = MutableStateFlow<String?>(null)
    val openId = _openId.asStateFlow()

    fun open(id: String) { _openId.value = id }
    fun close() { _openId.value = null }

    fun save(noteId: String, title: String, body: String, kind: String) = viewModelScope.launch {
        val source = when (kind) {
            "diagram" -> "code" to JsonPrimitive(body)
            "notebook" -> {
                if (parseNotebookPages(body) == null) return@launch
                "pages" to Json.parseToJsonElement(body)
            }
            else -> "body" to JsonPrimitive(body)
        }
        repo.patch(noteId, mapOf("title" to JsonPrimitive(title.trim()), source.first to source.second))
        repo.sync()
    }

    fun create(folder: String) = viewModelScope.launch {
        val id = repo.put("note", buildJsonObject {
            put("title", ""); put("body", ""); put("folder", folder); put("project", ""); put("pinned", false)
        })
        repo.sync()
        _openId.value = id
    }
}

/** Projects: the boards and the tasks that point to each one. */
class ProjectsViewModel(private val repo: Repository) : ViewModel() {
    private fun <T> stateOf(flow: Flow<T>, initial: T): StateFlow<T> =
        flow.stateIn(viewModelScope, SharingStarted.WhileSubscribed(5_000), initial)

    val projects = stateOf(repo.observe("project").map { l -> l.map { it.toProject() }.sortedBy { it.name.lowercase() } }, emptyList())
    val tasks = stateOf(repo.observe("task").map { l -> l.map { it.toTask() } }, emptyList())

    private val _openId = MutableStateFlow<String?>(null)
    val openId = _openId.asStateFlow()
    private val _confirmDelete = MutableStateFlow<String?>(null)
    val confirmDelete = _confirmDelete.asStateFlow()

    fun open(id: String) { _openId.value = id }
    fun close() { _openId.value = null }
    fun askDelete(id: String) { _confirmDelete.value = id }
    fun cancelDelete() { _confirmDelete.value = null }

    fun toggleTask(t: Task) = viewModelScope.launch {
        val done = !t.done
        repo.patch(
            t.id,
            mapOf(
                "done" to JsonPrimitive(done), "status" to JsonPrimitive(if (done) "done" else "todo"),
                "doneAt" to JsonPrimitive(if (done) Instant.now().toString() else ""),
            ),
        )
        repo.sync()
    }

    fun create(name: String, desc: String) = viewModelScope.launch {
        val id = repo.put("project", buildJsonObject {
            put("name", name.trim()); put("desc", desc.trim()); put("color", "#7c6cff")
        })
        repo.sync()
        _openId.value = id
    }

    fun remove(id: String) = viewModelScope.launch {
        repo.remove(id)
        repo.sync()
        _confirmDelete.value = null
        _openId.value = null
    }
}

enum class DeleteState { Idle, Running, Failed }
