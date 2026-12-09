package com.jdswe.estudio

import com.jdswe.estudio.domain.Greeting
import com.jdswe.estudio.domain.firstName
import com.jdswe.estudio.domain.greet
import org.junit.Assert.assertEquals
import org.junit.Assert.assertNull
import org.junit.Test

class WelcomeTest {
    @Test fun firstSignInIsRememberedAndTheNextOneIsWelcomeBack() {
        val (first, seen) = greet(emptyList(), "u1:email")
        assertEquals(Greeting.First, first)
        assertEquals(listOf("u1:email"), seen)
        assertEquals(Greeting.Back to seen, greet(seen, "u1:email"))
    }

    @Test fun eachSignInSpaceIsItsOwnAccount() {
        val (_, seen) = greet(emptyList(), "u1:email")
        assertEquals(Greeting.First, greet(seen, "u1:github").first)
    }

    @Test fun onlyTheLatestOwnersAreKept() {
        val seen = (1..20).map { "u$it:email" }
        val (_, next) = greet(seen, "new:email")
        assertEquals(20, next.size)
        assertEquals("new:email", next.last())
        assertEquals(Greeting.First, greet(next, "u1:email").first)
    }

    @Test fun firstNameIsTheFirstWordOrNothing() {
        assertEquals("Ana", firstName("  Ana María "))
        assertNull(firstName("   "))
    }
}
