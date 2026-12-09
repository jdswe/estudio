package com.jdswe.estudio.domain

import com.jdswe.estudio.domain.Item
import kotlinx.serialization.json.Json
import kotlinx.serialization.json.jsonObject
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Test
import java.time.LocalDateTime

class RemindersTest {
    private fun item(id: String, kind: String, json: String) = Item(id, kind, Json.parseToJsonElement(json).jsonObject, "")
    // 2026-12-09 is a Wednesday (web day 3).
    private val now = LocalDateTime.of(2026, 12, 9, 14, 0)

    @Test fun `a class is reminded its lead time before it starts, with the same key as the server`() {
        val items = listOf(
            item(SETTINGS_ID, "setting", """{"remindClass":15}"""),
            item("a", "class", """{"day":3,"start":"14:10","name":"Physics","room":"B2"}"""),
            item("d", "class", """{"day":3,"start":"13:50","name":"Started"}"""),
        )
        val first = planReminders(items, now).first()
        assertEquals("c:a:2026-12-09:14:10", first.key)
        assertEquals(LocalDateTime.of(2026, 12, 9, 13, 55), first.at)
        assertEquals(10, first.minutesLeft(now))
        assertTrue(planReminders(items, now).none { it.key.startsWith("c:d:2026-12-09") })
    }

    @Test fun `weekly classes repeat and calendar blocks keep their date`() {
        val items = listOf(
            item("a", "class", """{"day":4,"start":"08:00","name":"Thursday"}"""),
            item("e", "event", """{"date":"2026-12-10","start":"00:05","title":"Exam"}"""),
        )
        val keys = planReminders(items, now).map { it.key }
        assertEquals(listOf("c:e:2026-12-10:00:05", "c:a:2026-12-10:08:00"), keys)
    }

    @Test fun `open tasks are reminded before they are due, done ones never`() {
        val items = listOf(
            item("t1", "task", """{"title":"Essay","due":"2026-12-09","time":"14:45"}"""),
            item("t2", "task", """{"title":"Done","due":"2026-12-09","time":"14:45","done":true}"""),
            item("t3", "task", """{"title":"Late","due":"2026-12-09","time":"13:00"}"""),
            item("t4", "task", """{"title":"Tonight","due":"2026-12-09"}"""),
        )
        val plan = planReminders(items, now)
        assertEquals(listOf("t:t1:2026-12-09:14:45", "t:t4:2026-12-09:"), plan.map { it.key })
        assertEquals(LocalDateTime.of(2026, 12, 9, 13, 45), plan[0].at)
        assertEquals(LocalDateTime.of(2026, 12, 9, 22, 59), plan[1].at)
    }

    @Test fun `bad lead times fall back to defaults and are capped at three hours`() {
        val items = listOf(
            item(SETTINGS_ID, "setting", """{"remindClass":0,"remindTask":99999}"""),
            item("a", "class", """{"day":3,"start":"15:00","name":"A"}"""),
            item("t", "task", """{"title":"Big","due":"2026-12-09","time":"20:00"}"""),
        )
        val plan = planReminders(items, now).associateBy { it.key.first() }
        assertEquals(LocalDateTime.of(2026, 12, 9, 14, 50), plan['c']!!.at)
        assertEquals(LocalDateTime.of(2026, 12, 9, 17, 0), plan['t']!!.at)
    }
}
