package com.jdswe.estudio.data

import android.content.SharedPreferences
import androidx.core.content.edit
import kotlinx.serialization.Serializable
import kotlinx.serialization.encodeToString
import kotlinx.serialization.json.Json

/** One line of the Bit chat, as the screen shows it. */
@Serializable
data class ChatMessage(val role: String, val text: String, val local: Boolean = false, val res: Int? = null)

/** Keeps the visible chat history on the phone (the context itself starts fresh). */
class BitChatStore(private val prefs: SharedPreferences) {
    private val json = Json { ignoreUnknownKeys = true }

    fun load(): List<ChatMessage> =
        runCatching { json.decodeFromString<List<ChatMessage>>(prefs.getString("messages", null) ?: "[]") }
            .getOrDefault(emptyList())

    fun clear() = prefs.edit { clear() }

    /** Identifies this install in the synced chat, so the phone ignores its own echo (#36). */
    val device: String
        get() = prefs.getString("device", null) ?: java.util.UUID.randomUUID().toString().also { prefs.edit { putString("device", it) } }

    /** updated_at of the last synced chat taken from another device. */
    var seen: String?
        get() = prefs.getString("seen", null)
        set(value) = prefs.edit { putString("seen", value) }

    fun save(messages: List<ChatMessage>) {
        prefs.edit { putString("messages", json.encodeToString(messages.takeLast(80))) }
    }
}
