package com.jdswe.estudio.domain

import kotlinx.serialization.Serializable
import kotlinx.serialization.json.JsonObject

/** A stored item with its parsed JSON fields: a task, class, habit, note, setting... ([kind]). */
data class Item(val id: String, val kind: String, val data: JsonObject, val updatedAt: String)

/** Where the last sync with the server stands. */
enum class SyncState { Idle, Running, Ok, Error, Offline }

/** Outcome of choosing a username (#17). */
enum class UsernameResult { Saved, Invalid, Taken, Reserved, Error }

/** What happened when one of Bit's tools ran; [msg] goes back to the model. */
data class ToolResult(val ok: Boolean, val msg: String)

/** One line of the Bit chat, as the screen shows it; [res] is a string resource for local notices. */
@Serializable
data class ChatMessage(val role: String, val text: String, val local: Boolean = false, val res: Int? = null)

/** The Bit chat kept on this phone. */
interface ChatHistory {
    /** Identifies this phone in the synced chat (#36). */
    val device: String
    /** updatedAt of the last synced chat this phone applied, so it isn't applied twice. */
    var seen: String?
    fun load(): List<ChatMessage>
    fun save(messages: List<ChatMessage>)
    fun clear()
}
