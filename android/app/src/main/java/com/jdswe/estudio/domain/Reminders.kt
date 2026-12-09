package com.jdswe.estudio.domain

import com.jdswe.estudio.data.Item
import java.time.Duration
import java.time.LocalDate
import java.time.LocalDateTime
import java.time.LocalTime

/** One upcoming reminder (#41): shown at [at], for something that starts or is due at [start]. */
data class Reminder(val key: String, val at: LocalDateTime, val start: LocalDateTime, val isClass: Boolean, val title: String, val detail: String) {
    fun minutesLeft(now: LocalDateTime): Long = Duration.between(now, start).toMinutes().coerceAtLeast(1)
}

/**
 * The reminders of the next [hours] hours, earliest first. Same rules and keys as the web and
 * the server: a class or calendar block `remindClass` minutes before it starts, an open task
 * `remindTask` minutes before it is due (end of day when it has no time).
 */
fun planReminders(items: List<Item>, now: LocalDateTime, hours: Long = 48): List<Reminder> {
    val setting = items.firstOrNull { it.kind == "setting" && it.id == SETTINGS_ID }?.data
    val leadClass = lead(setting?.int("remindClass", 10), 10)
    val leadTask = lead(setting?.int("remindTask", 60), 60)
    val until = now.plusHours(hours)
    val out = mutableListOf<Reminder>()

    var date = now.toLocalDate()
    while (!date.atStartOfDay().isAfter(until)) {
        val weekday = date.dayOfWeek.value % 7 // 0 = Sunday, as the web stores it
        for (item in items) {
            val isClass = item.kind == "class" && item.data.int("day", -1) == weekday
            val isEvent = item.kind == "event" && item.data.str("date") == date.toString()
            if (!isClass && !isEvent) continue
            val raw = item.data.str("start")
            val time = parseTime(raw) ?: continue
            val start = date.atTime(time)
            val title = item.data.str(if (isClass) "name" else "title")
            val detail = item.data.str(if (isClass) "room" else "notes").take(80)
            out += Reminder("c:${item.id}:$date:${raw.take(5)}", start.minusMinutes(leadClass), start, true, title, detail)
        }
        date = date.plusDays(1)
    }

    for (item in items) {
        if (item.kind != "task" || item.data.bool("done")) continue
        val due = runCatching { LocalDate.parse(item.data.str("due")) }.getOrNull() ?: continue
        val time = item.data.str("time").take(5)
        val start = due.atTime(parseTime(time.ifBlank { "23:59" }) ?: continue)
        out += Reminder("t:${item.id}:$due:$time", start.minusMinutes(leadTask), start, false, item.data.str("title"), time)
    }
    return out.filter { it.start.isAfter(now) && !it.at.isAfter(until) }.sortedBy { it.at }
}

private fun lead(v: Int?, fallback: Int): Long = (v ?: fallback).let { if (it < 1) fallback else minOf(it, 180) }.toLong()
private fun parseTime(t: String): LocalTime? =
    Regex("^(\\d{1,2}):(\\d{2})").find(t)?.destructured?.let { (h, m) -> runCatching { LocalTime.of(h.toInt(), m.toInt()) }.getOrNull() }
