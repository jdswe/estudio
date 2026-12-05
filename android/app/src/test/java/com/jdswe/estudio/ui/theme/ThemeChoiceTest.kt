package com.jdswe.estudio.ui.theme

import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test

class ThemeChoiceTest {
    @Test fun systemFollowsThePhone() {
        assertTrue(ThemeChoice.System.isDark(systemDark = true))
        assertFalse(ThemeChoice.System.isDark(systemDark = false))
    }

    @Test fun lightAndDarkOverrideTheSystem() {
        assertFalse(ThemeChoice.Light.isDark(systemDark = true))
        assertTrue(ThemeChoice.Dark.isDark(systemDark = false))
    }

    @Test fun tagsAreReadCaseInsensitivelyWithAFallback() {
        assertEquals(ThemeChoice.Dark, ThemeChoice.fromTag("dark"))
        assertEquals(ThemeChoice.Light, ThemeChoice.fromTag("LIGHT"))
        assertEquals(ThemeChoice.System, ThemeChoice.fromTag(null))
        assertEquals(ThemeChoice.System, ThemeChoice.fromTag("unknown"))
    }
}
