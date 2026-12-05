package com.jdswe.estudio.domain

import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Test

class FocusRulesTest {
    @Test fun focusUsesTheSettingAndBreaksAreFixed() {
        assertEquals(25, durationMinutes(FocusMode.Focus, 25))
        assertEquals(50, durationMinutes(FocusMode.Focus, 50))
        assertEquals(25, durationMinutes(FocusMode.Focus, 0))
        assertEquals(5, durationMinutes(FocusMode.ShortBreak, 50))
        assertEquals(15, durationMinutes(FocusMode.LongBreak, 50))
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
