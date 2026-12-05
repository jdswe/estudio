package com.jdswe.estudio.domain

import kotlinx.serialization.json.JsonArray
import kotlinx.serialization.json.JsonObject
import kotlinx.serialization.json.JsonPrimitive
import kotlinx.serialization.json.contentOrNull
import kotlinx.serialization.json.jsonObject
import kotlinx.serialization.json.jsonPrimitive

/** One tool call Bit asked the app to run. */
data class ToolUse(val id: String, val name: String, val input: JsonObject)

/** What a `bit` function answer contains: text for the user and tools to run. */
data class BitReply(val text: String, val tools: List<ToolUse>, val refusal: Boolean)

/**
 * Reads the same message shape the web uses: `{ content: [{type:"text"},
 * {type:"tool_use", id, name, input}], stop_reason }`.
 */
fun parseBitReply(json: JsonObject): BitReply {
    val content = json["content"] as? JsonArray ?: JsonArray(emptyList())
    val text = content.mapNotNull { block ->
        val o = block as? JsonObject ?: return@mapNotNull null
        if (o["type"]?.jsonPrimitive?.contentOrNull != "text") null else o["text"]?.jsonPrimitive?.contentOrNull
    }.joinToString("\n\n")
    val tools = content.mapNotNull { block ->
        val o = block as? JsonObject ?: return@mapNotNull null
        if (o["type"]?.jsonPrimitive?.contentOrNull != "tool_use") return@mapNotNull null
        ToolUse(
            id = o["id"]?.jsonPrimitive?.contentOrNull.orEmpty(),
            name = o["name"]?.jsonPrimitive?.contentOrNull.orEmpty(),
            input = runCatching { o["input"]?.jsonObject }.getOrNull() ?: JsonObject(emptyMap()),
        )
    }
    return BitReply(text, tools, json["stop_reason"]?.jsonPrimitive?.contentOrNull == "refusal")
}

/** The tool result message Bit expects back. */
fun toolResultJson(id: String, content: String, isError: Boolean): JsonObject = JsonObject(
    mapOf(
        "type" to JsonPrimitive("tool_result"),
        "tool_use_id" to JsonPrimitive(id),
        "content" to JsonPrimitive(content),
        "is_error" to JsonPrimitive(isError),
    ),
)
