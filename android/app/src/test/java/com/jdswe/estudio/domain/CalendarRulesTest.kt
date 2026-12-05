package com.jdswe.estudio.domain

import org.junit.Assert.assertEquals
import org.junit.Test
import java.time.DayOfWeek
import java.time.LocalDate
import java.time.LocalTime

class CalendarRulesTest {
    private val monday = LocalDate.of(2026, 12, 7) // Monday
    private val classes = listOf(
        WeeklyClass("Databases", DayOfWeek.MONDAY, LocalTime.of(8, 0), LocalTime.of(10, 0), "Lab 2"),
        WeeklyClass("Maths", DayOfWeek.MONDAY, LocalTime.of(14, 0), LocalTime.of(15, 30)),
        WeeklyClass("English", DayOfWeek.TUESDAY, LocalTime.of(9, 0)),
    )
    private val events = listOf(
        CalendarEvent("e1", monday, "Group meeting", LocalTime.of(11, 0), LocalTime.of(12, 0), "meeting", "Project"),
        CalendarEvent("e2", monday.plusDays(1), "Other day", LocalTime.of(7, 0), LocalTime.of(8, 0), "study", ""),
    )

    @Test fun dayBlocksMixClassesAndEventsSortedByStart() {
        val blocks = dayBlocks(monday, classes, events)
        assertEquals(listOf("Databases", "Group meeting", "Maths"), blocks.map { it.title })
        assertEquals(BlockKind.Class, blocks[0].kind)
        assertEquals(BlockKind.Event, blocks[1].kind)
        assertEquals(120, blocks[0].duration)
        assertEquals("Lab 2", blocks[0].subtitle)
    }

    @Test fun classWithoutEndLastsOneHour() {
        val tuesday = dayBlocks(monday.plusDays(1), classes, events).filter { it.kind == BlockKind.Class }
        assertEquals(60, tuesday.single().duration)
    }

    @Test fun freeSlotsSkipPastAndStartFromNow() {
        val now = 9 * 60
        val blocks = dayBlocks(monday, classes, events)
        val free = freeSlots(monday, blocks, from = 7 * 60, to = 18 * 60, today = monday, nowMin = now)
        assertEquals(10 * 60..11 * 60, free.first().first..free.first().last)
        assertEquals(15 * 60 + 30..18 * 60, free.last().first..free.last().last)
        assertEquals(emptyList<IntRange>(), freeSlots(monday.minusDays(1), blocks, 0, 1440, monday, now))
    }

    @Test fun shortGapsAreHidden() {
        val busy = listOf(
            ScheduleBlock("a", "", 8 * 60, 9 * 60, BlockKind.Class),
            ScheduleBlock("b", "", 9 * 60 + 10, 10 * 60, BlockKind.Class),
        )
        assertEquals(emptyList<IntRange>(), freeSlots(monday, busy, 8 * 60, 10 * 60, today = monday, nowMin = 7 * 60, minLength = 30))
        val withLongGap = busy + ScheduleBlock("c", "", 11 * 60, 12 * 60, BlockKind.Class)
        val free = freeSlots(monday, withLongGap, 8 * 60, 13 * 60, today = monday, nowMin = 7 * 60, minLength = 30)
        assertEquals(listOf(10 * 60..11 * 60, 12 * 60..13 * 60), free.map { it.first..it.last })
    }

    @Test fun weekStartsOnMonday() {
        assertEquals(DayOfWeek.MONDAY, weekDays(monday.plusDays(3)).first().dayOfWeek)
        assertEquals(7, weekDays(monday).size)
    }

    @Test fun durationLabels() {
        assertEquals("45 min", durationLabel(45))
        assertEquals("2 h", durationLabel(120))
        assertEquals("1 h 30 min", durationLabel(90))
    }
}
