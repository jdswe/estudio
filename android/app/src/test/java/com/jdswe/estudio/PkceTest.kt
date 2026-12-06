package com.jdswe.estudio

import com.jdswe.estudio.data.auth.Pkce
import org.junit.Assert.assertEquals
import org.junit.Assert.assertNotEquals
import org.junit.Assert.assertTrue
import org.junit.Test

class PkceTest {
    // RFC 7636, appendix B.
    @Test fun matchesTheRfcExample() {
        assertEquals(
            "E9Melhoa2OwvFrEMTJguCHaoeK1t8URWbuGJSstw-cM",
            Pkce.challenge("dBjftJeZ4CVP-mB92K27uhbUJU1p1r_wW1gFWFOEjXk"),
        )
    }

    @Test fun verifiersAreUrlSafeAndUnique() {
        val a = Pkce.verifier()
        val b = Pkce.verifier()
        assertNotEquals(a, b)
        assertEquals(43, a.length)
        assertTrue(a.matches(Regex("[A-Za-z0-9_-]+")))
    }
}
