package com.jdswe.estudio.feature.bit

import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import com.jdswe.estudio.R
import com.jdswe.estudio.domain.BitGateway
import com.jdswe.estudio.domain.ChatHistory
import com.jdswe.estudio.domain.ChatMessage
import com.jdswe.estudio.domain.ItemStore
import com.jdswe.estudio.domain.SETTINGS_ID
import com.jdswe.estudio.domain.ServiceException
import com.jdswe.estudio.domain.Settings
import com.jdswe.estudio.domain.parseBitReply
import com.jdswe.estudio.domain.toSettings
import com.jdswe.estudio.domain.toTask
import com.jdswe.estudio.domain.toWeeklyClass
import com.jdswe.estudio.domain.toolResultJson
import java.time.LocalDate
import java.time.LocalDateTime
import java.util.Locale
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.SharingStarted
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.map
import kotlinx.coroutines.flow.stateIn
import kotlinx.coroutines.launch
import kotlinx.serialization.json.JsonArray
import kotlinx.serialization.json.JsonObject
import kotlinx.serialization.json.buildJsonArray
import kotlinx.serialization.json.buildJsonObject
import kotlinx.serialization.json.contentOrNull
import kotlinx.serialization.json.intOrNull
import kotlinx.serialization.json.jsonPrimitive
import kotlinx.serialization.json.put

/** Bit chat: the same `bit` Edge Function as the web, with its tool calls applied on the device. */
class BitViewModel(private val repo: ItemStore, private val bit: BitGateway, private val store: ChatHistory) : ViewModel() {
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
                    val raw = bit.bit(history)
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
                        val r = bit.applyTool(use.name, use.input)
                        toolResultJson(use.id, r.msg, !r.ok)
                    }
                    history += buildJsonObject { put("role", "user"); put("content", JsonArray(results)) }
                }
                publish()
                repo.sync()
            } catch (e: java.io.IOException) {
                _error.value = R.string.err_network
            } catch (e: ServiceException) {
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
