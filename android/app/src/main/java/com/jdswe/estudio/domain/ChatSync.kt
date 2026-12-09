package com.jdswe.estudio.domain

import com.jdswe.estudio.data.ChatMessage
import kotlinx.serialization.json.JsonArray
import kotlinx.serialization.json.JsonObject
import kotlinx.serialization.json.buildJsonArray
import kotlinx.serialization.json.buildJsonObject
import kotlinx.serialization.json.contentOrNull
import kotlinx.serialization.json.jsonPrimitive
import kotlinx.serialization.json.put

/** The synced Bit chat item (#36): same id and format as the web (`ChatSync` in web/store.js). */
const val CHAT_ID = "00000000-0000-4000-8000-000000000002"

/**
 * The synced copy is the visible conversation only: who spoke and what was said. Tool calls
 * and the app context stay on the device. It keeps the newest messages that fit the 16 KB row.
 */
object ChatSync {
    private const val MAX_JSON = 14_000

    fun data(messages: List<ChatMessage>, device: String): JsonObject {
        var lines = messages.filter { !it.local && it.text.isNotBlank() }
            .map { (if (it.role == "user") "user" else "assistant") to it.text.trim().take(4_000) }
            .takeLast(40)
        while (lines.isNotEmpty() && encode(lines).toString().length > MAX_JSON) lines = lines.drop(1)
        lines = lines.dropWhile { it.first != "user" }
        return buildJsonObject {
            put("v", 1)
            put("by", device)
            put("msgs", encode(lines))
        }
    }

    fun messages(data: JsonObject): List<ChatMessage> =
        (data["msgs"] as? JsonArray).orEmpty().mapNotNull { e ->
            val o = e as? JsonObject ?: return@mapNotNull null
            val text = o["text"]?.jsonPrimitive?.contentOrNull?.takeIf { it.isNotBlank() } ?: return@mapNotNull null
            ChatMessage(if (o["role"]?.jsonPrimitive?.contentOrNull == "user") "user" else "assistant", text)
        }

    /** History Bit can continue from: text only, alternating, starting with the user, context first. */
    fun history(messages: List<ChatMessage>, context: String): List<JsonObject> {
        val turns = mutableListOf<Pair<String, StringBuilder>>()
        messages.filter { !it.local && it.text.isNotBlank() }.forEach { m ->
            val role = if (m.role == "user") "user" else "assistant"
            if (turns.isEmpty() && role != "user") return@forEach
            val last = turns.lastOrNull()
            if (last != null && last.first == role) last.second.append("\n\n").append(m.text)
            else turns += role to StringBuilder(m.text)
        }
        return turns.mapIndexed { i, (role, text) ->
            buildJsonObject {
                put("role", role)
                put("content", buildJsonArray {
                    if (i == 0) add(buildJsonObject { put("type", "text"); put("text", context) })
                    add(buildJsonObject { put("type", "text"); put("text", text.toString()) })
                })
            }
        }
    }

    private fun encode(lines: List<Pair<String, String>>) = buildJsonArray {
        lines.forEach { (role, text) -> add(buildJsonObject { put("role", role); put("text", text) }) }
    }
}
