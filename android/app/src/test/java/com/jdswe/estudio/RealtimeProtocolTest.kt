package com.jdswe.estudio

import com.jdswe.estudio.data.RealtimeProtocol
import com.jdswe.estudio.data.RealtimeProtocol.Event
import kotlinx.serialization.json.Json
import kotlinx.serialization.json.jsonArray
import kotlinx.serialization.json.jsonObject
import kotlinx.serialization.json.jsonPrimitive
import org.junit.Assert.assertEquals
import org.junit.Test

class RealtimeProtocolTest {
    private val topic = "realtime:items-u-email"

    @Test fun joinSubscribesOnlyToRlsCheckedEventsOfThisUser() {
        val m = Json.parseToJsonElement(RealtimeProtocol.joinMessage(topic, "u", "tok", "1")).jsonObject
        assertEquals("phx_join", m["event"]!!.jsonPrimitive.content)
        val payload = m["payload"]!!.jsonObject
        assertEquals("tok", payload["access_token"]!!.jsonPrimitive.content)
        val changes = payload["config"]!!.jsonObject["postgres_changes"]!!.jsonArray.map { it.jsonObject }
        assertEquals(listOf("INSERT", "UPDATE"), changes.map { it["event"]!!.jsonPrimitive.content })
        changes.forEach {
            assertEquals("items", it["table"]!!.jsonPrimitive.content)
            assertEquals("user_id=eq.u", it["filter"]!!.jsonPrimitive.content)
        }
    }

    @Test fun parsesJoinReplyChangesAndErrors() {
        assertEquals(Event.Joined, RealtimeProtocol.parse("""{"topic":"$topic","event":"phx_reply","ref":"1","payload":{"status":"ok"}}""", topic))
        assertEquals(Event.Other, RealtimeProtocol.parse("""{"topic":"phoenix","event":"phx_reply","ref":"2","payload":{"status":"ok"}}""", topic))
        assertEquals(Event.Changed("google"), RealtimeProtocol.parse("""{"topic":"$topic","event":"postgres_changes","payload":{"data":{"type":"UPDATE","record":{"space":"google"}}}}""", topic))
        assertEquals(Event.Closed, RealtimeProtocol.parse("""{"topic":"$topic","event":"phx_error","payload":{}}""", topic))
        assertEquals(Event.Other, RealtimeProtocol.parse("not json", topic))
    }

    @Test fun backoffDoublesUpToThirtySeconds() {
        assertEquals(listOf(1_000L, 2_000L, 4_000L, 8_000L, 16_000L, 30_000L), (1..6).map(RealtimeProtocol::backoffMillis))
    }
}
