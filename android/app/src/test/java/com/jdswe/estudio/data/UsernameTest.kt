package com.jdswe.estudio.data

import org.junit.Assert.assertEquals
import org.junit.Assert.assertNull
import org.junit.Test

class UsernameTest {
    @Test fun `usernames are trimmed and lowercased`() {
        assertEquals("ana_1", normalizeUsername("  @Ana_1 "))
        assertEquals("pat", normalizeUsername("pat"))
    }

    @Test fun `usernames follow the same rule as the database`() {
        assertNull(normalizeUsername("ab"))
        assertNull(normalizeUsername("a".repeat(21)))
        assertNull(normalizeUsername("ana maria"))
        assertNull(normalizeUsername("ana-maria"))
        assertNull(normalizeUsername("añá"))
        assertEquals("a".repeat(20), normalizeUsername("a".repeat(20)))
    }
}
