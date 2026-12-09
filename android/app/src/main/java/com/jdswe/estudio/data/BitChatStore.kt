package com.jdswe.estudio.data

import android.content.SharedPreferences
import androidx.core.content.edit
import com.jdswe.estudio.domain.ChatHistory
import com.jdswe.estudio.domain.ChatMessage
import kotlinx.serialization.Serializable
import kotlinx.serialization.encodeToString
import kotlinx.serialization.json.Json


/** Keeps the visible chat history on the phone (the context itself starts fresh). */
class BitChatStore(private val prefs: SharedPreferences) : ChatHistory {
    private val json = Json { ignoreUnknownKeys = true }

    override fun load(): List<ChatMessage> =
        runCatching { json.decodeFromString<List<ChatMessage>>(prefs.getString("messages", null) ?: "[]") }
            .getOrDefault(emptyList())

    override fun clear() = prefs.edit { clear() }

    /** Identifies this install in the synced chat, so the phone ignores its own echo (#36). */
    override val device: String
        get() = prefs.getString("device", null) ?: java.util.UUID.randomUUID().toString().also { prefs.edit { putString("device", it) } }

    /** updated_at of the last synced chat taken from another device. */
    override var seen: String?
        get() = prefs.getString("seen", null)
        set(value) = prefs.edit { putString("seen", value) }

    override fun save(messages: List<ChatMessage>) {
        prefs.edit { putString("messages", json.encodeToString(messages.takeLast(80))) }
    }
}
