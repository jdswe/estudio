package com.jdswe.estudio.domain

import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Test

class FocusRulesTest {
    @Test fun durationsComeFromTheSyncedSettings() {
        val plan = FocusPlan(focus = 50, short = 10, long = 30, longEvery = 3)
        assertEquals(50, durationMinutes(FocusMode.Focus, plan))
        assertEquals(10, durationMinutes(FocusMode.ShortBreak, plan))
        assertEquals(30, durationMinutes(FocusMode.LongBreak, plan))
    }

    @Test fun outOfRangeSettingsFallBackToTheWebDefaults() {
        val plan = FocusPlan(focus = 0, short = -1, long = 999, longEvery = 0)
        assertEquals(25, durationMinutes(FocusMode.Focus, plan))
        assertEquals(5, durationMinutes(FocusMode.ShortBreak, plan))
        assertEquals(15, durationMinutes(FocusMode.LongBreak, plan))
        assertEquals(4, plan.valid().longEvery)
    }

    @Test fun settingsCarryTheBreakLengths() {
        val s = Item("settings", "setting", kotlinx.serialization.json.buildJsonObject {
            put("focus", kotlinx.serialization.json.JsonPrimitive(40)); put("short", kotlinx.serialization.json.JsonPrimitive(8))
            put("long", kotlinx.serialization.json.JsonPrimitive(20)); put("longEvery", kotlinx.serialization.json.JsonPrimitive(2))
        }, "").toSettings()
        assertEquals(FocusPlan(40, 8, 20, 2), s.focusPlan())
        assertEquals(FocusPlan(), null.toSettings().focusPlan())
    }

    @Test fun longBreakFollowsTheSetting() {
        assertEquals(FocusMode.LongBreak, nextMode(FocusMode.Focus, 2, longEvery = 2))
        assertEquals(FocusMode.ShortBreak, nextMode(FocusMode.Focus, 3, longEvery = 2))
        assertEquals(FocusMode.LongBreak, nextMode(FocusMode.Focus, 6, longEvery = 3))
    }

    @Test fun longBreakComesAfterFourFocusSessions() {
        assertEquals(FocusMode.ShortBreak, nextMode(FocusMode.Focus, 1))
        assertEquals(FocusMode.ShortBreak, nextMode(FocusMode.Focus, 3))
        assertEquals(FocusMode.LongBreak, nextMode(FocusMode.Focus, 4))
        assertEquals(FocusMode.LongBreak, nextMode(FocusMode.Focus, 8))
        assertEquals(FocusMode.Focus, nextMode(FocusMode.ShortBreak, 2))
        assertEquals(FocusMode.Focus, nextMode(FocusMode.LongBreak, 4))
    }

    @Test fun clockRoundsUpAndNeverGoesNegative() {
        assertEquals("25:00", clockText(25 * 60_000L))
        assertEquals("24:59", clockText(24 * 60_000L + 58_001))
        assertEquals("00:01", clockText(1))
        assertEquals("00:00", clockText(0))
        assertEquals("00:00", clockText(-500))
    }

    @Test fun progressGoesFromZeroToOne() {
        assertEquals(0f, progress(1_500_000, 1_500_000), 0.001f)
        assertEquals(0.5f, progress(750_000, 1_500_000), 0.001f)
        assertTrue(progress(0, 1_500_000) == 1f)
        assertEquals(0f, progress(0, 0), 0.001f)
    }
}
