package com.jdswe.estudio

import com.jdswe.estudio.domain.ChatMessage
import com.jdswe.estudio.domain.ChatSync
import kotlinx.serialization.json.JsonArray
import kotlinx.serialization.json.Json
import kotlinx.serialization.json.jsonArray
import kotlinx.serialization.json.jsonObject
import kotlinx.serialization.json.jsonPrimitive
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Test

class ChatSyncTest {
    @Test fun syncsOnlyTheVisibleConversation() {
        val data = ChatSync.data(listOf(
            ChatMessage("assistant", "orphan greeting"),
            ChatMessage("user", "plan my week"),
            ChatMessage("assistant", "", local = true, res = 1),
            ChatMessage("assistant", "Done: 3 blocks."),
        ), "phone")
        assertEquals("phone", data["by"]!!.jsonPrimitive.content)
        assertEquals(listOf(ChatMessage("user", "plan my week"), ChatMessage("assistant", "Done: 3 blocks.")), ChatSync.messages(data))
    }

    @Test fun keepsTheNewestMessagesThatFitTheRowLimit() {
        val long = (1..60).map { ChatMessage(if (it % 2 == 1) "user" else "assistant", "m$it " + "x".repeat(900)) }
        val data = ChatSync.data(long, "d")
        assertTrue(data.toString().length < 16_000)
        val kept = ChatSync.messages(data)
        assertEquals("user", kept.first().role)
        assertTrue(kept.last().text.startsWith("m60 "))
    }

    @Test fun historyAlternatesStartsWithUserAndCarriesContext() {
        val h = ChatSync.history(listOf(
            ChatMessage("assistant", "hi"), ChatMessage("user", "a"), ChatMessage("user", "b"), ChatMessage("assistant", "c"),
        ), "CTX")
        assertEquals(listOf("user", "assistant"), h.map { it["role"]!!.jsonPrimitive.content })
        val first = h[0]["content"]!!.jsonArray.map { it.jsonObject["text"]!!.jsonPrimitive.content }
        assertEquals(listOf("CTX", "a\n\nb"), first)
    }

    @Test fun readsTheWebFormat() {
        val web = Json.parseToJsonElement("""{"v":1,"by":"web","msgs":[{"role":"user","text":"hola"},{"role":"assistant","text":"¡Hola!"},{"role":"user"}]}""").jsonObject
        assertEquals(listOf(ChatMessage("user", "hola"), ChatMessage("assistant", "¡Hola!")), ChatSync.messages(web))
        assertTrue(ChatSync.messages(Json.parseToJsonElement("""{"msgs":[]}""").jsonObject).isEmpty())
        assertTrue((ChatSync.data(emptyList(), "d")["msgs"] as JsonArray).isEmpty())
    }
}
