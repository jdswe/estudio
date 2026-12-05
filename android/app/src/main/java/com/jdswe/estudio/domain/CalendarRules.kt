package com.jdswe.estudio.domain

import java.time.LocalDate
import java.time.LocalTime

enum class BlockKind { Class, Event }

/** One thing on the agenda: a weekly class or a one-off event. */
data class ScheduleBlock(
    val title: String,
    val subtitle: String,
    /** Minutes from midnight. */
    val start: Int,
    val end: Int,
    val kind: BlockKind,
) {
    val duration: Int get() = (end - start).coerceAtLeast(0)
}

private fun LocalTime.minutes(): Int = hour * 60 + minute

/** Classes of that weekday plus the events of that date, sorted by start time. */
fun dayBlocks(date: LocalDate, classes: List<WeeklyClass>, events: List<CalendarEvent>): List<ScheduleBlock> = (
    classes.filter { it.weekday == date.dayOfWeek }.map {
        ScheduleBlock(
            it.name.ifBlank { "Class" }, it.room, it.start.minutes(),
            (it.end ?: it.start.plusHours(1)).minutes(), BlockKind.Class,
        )
    } + events.filter { it.date == date }.map {
        val start = it.start ?: LocalTime.of(8, 0)
        ScheduleBlock(it.title, it.notes, start.minutes(), (it.end ?: start.plusHours(1)).minutes(), BlockKind.Event)
    }
).sortedWith(compareBy({ it.start }, { it.end }))

/**
 * Gaps of at least [minLength] minutes inside the visible day range. Past days
 * show none and today starts from now, like the web.
 */
fun freeSlots(
    date: LocalDate,
    blocks: List<ScheduleBlock>,
    from: Int,
    to: Int,
    today: LocalDate,
    nowMin: Int,
    minLength: Int = 30,
): List<IntRange> {
    if (date.isBefore(today) || to <= from) return emptyList()
    var cursor = from
    if (date == today) cursor = maxOf(cursor, ((nowMin + 14) / 15) * 15)
    val out = mutableListOf<IntRange>()
    for (b in blocks.sortedBy { it.start }) {
        if (b.start > cursor) out += cursor..minOf(b.start, to)
        cursor = maxOf(cursor, b.end)
    }
    if (cursor < to) out += cursor..to
    return out.filter { it.last - it.first >= minLength }
}

/** Monday..Sunday of the week that contains [date]. */
fun weekDays(date: LocalDate): List<LocalDate> {
    val start = weekStart(date)
    return (0L..6L).map { start.plusDays(it) }
}

/** "45 min", "2 h", "1 h 30 min" - short and the same in every language. */
fun durationLabel(minutes: Int): String {
    val h = minutes / 60
    val m = minutes % 60
    return when {
        h == 0 -> "$m min"
        m == 0 -> "$h h"
        else -> "$h h $m min"
    }
}

/** "08:30" for the agenda rows. */
fun clock(min: Int): String = "%02d:%02d".format(min / 60, min % 60)
