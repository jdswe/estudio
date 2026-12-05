package com.jdswe.estudio

import com.jdswe.estudio.ui.AuthError
import com.jdswe.estudio.ui.AuthMode
import com.jdswe.estudio.ui.validateAuth
import org.junit.Assert.assertEquals
import org.junit.Assert.assertNull
import org.junit.Test

class AuthValidationTest {
    private val email = "student@example.org"

    @Test fun allModesRejectMalformedEmail() {
        for (mode in AuthMode.entries) {
            for (invalid in listOf("", "a@b", "a@@b.org", "a@b..org", "a b@c.org")) {
                assertEquals(AuthError.Email, validateAuth(mode, "", invalid, ""))
            }
        }
    }

    @Test fun recoveryOnlyNeedsEmail() {
        assertNull(validateAuth(AuthMode.Recover, "", "  $email  ", ""))
    }

    @Test fun signInRequiresPasswordButAllowsExistingShortPasswords() {
        assertEquals(AuthError.Password, validateAuth(AuthMode.SignIn, "", email, ""))
        assertNull(validateAuth(AuthMode.SignIn, "", email, "x"))
    }

    @Test fun signUpAcceptsOptionalNameAndEnforcesBoundaries() {
        assertEquals(AuthError.WeakPassword, validateAuth(AuthMode.SignUp, "", email, "x".repeat(7)))
        assertNull(validateAuth(AuthMode.SignUp, "", email, "x".repeat(8)))
        assertNull(validateAuth(AuthMode.SignUp, "a".repeat(40), email, "x".repeat(8)))
        assertEquals(AuthError.Name, validateAuth(AuthMode.SignUp, "a".repeat(41), email, "x".repeat(8)))
    }
}
