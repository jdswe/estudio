package com.jdswe.estudio.domain

import kotlinx.serialization.json.JsonObject
import kotlinx.serialization.json.buildJsonObject
import kotlinx.serialization.json.put
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test

class BitProtocolTest {
    @Test fun readsTextAndToolCalls() {
        val json = JsonObject(
            mapOf(
                "content" to kotlinx.serialization.json.JsonArray(
                    listOf(
                        buildJsonObject { put("type", "text"); put("text", "Voy a crear la tarea.") },
                        buildJsonObject {
                            put("type", "tool_use"); put("id", "t1"); put("name", "create_task")
                            put("input", buildJsonObject { put("title", "Ensayo") })
                        },
                    ),
                ),
                "stop_reason" to kotlinx.serialization.json.JsonPrimitive("tool_use"),
            ),
        )
        val reply = parseBitReply(json)
        assertEquals("Voy a crear la tarea.", reply.text)
        assertEquals(1, reply.tools.size)
        assertEquals("create_task", reply.tools[0].name)
        assertEquals("Ensayo", reply.tools[0].input["title"]?.toString()?.trim('"'))
        assertFalse(reply.refusal)
    }

    @Test fun refusalAndEmptyContent() {
        assertTrue(parseBitReply(JsonObject(mapOf("stop_reason" to kotlinx.serialization.json.JsonPrimitive("refusal")))).refusal)
        val empty = parseBitReply(JsonObject(emptyMap()))
        assertEquals("", empty.text)
        assertEquals(emptyList<ToolUse>(), empty.tools)
    }

    @Test fun toolResultMessageShape() {
        val r = toolResultJson("t1", "created task id=abc", isError = false)
        assertEquals("tool_result", r["type"]?.toString()?.trim('"'))
        assertEquals("t1", r["tool_use_id"]?.toString()?.trim('"'))
        assertEquals("false", r["is_error"]?.toString())
    }
}
