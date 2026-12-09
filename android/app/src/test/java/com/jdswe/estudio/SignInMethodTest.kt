package com.jdswe.estudio

import com.jdswe.estudio.data.auth.Session
import com.jdswe.estudio.data.remote.AuthResponse
import com.jdswe.estudio.data.signInMethod
import kotlinx.serialization.json.Json
import org.junit.Assert.assertEquals
import org.junit.Test

class SignInMethodTest {
    @Test fun theMethodThatStartedTheSessionWins() =
        assertEquals("github", signInMethod("github", "email", "email"))

    @Test fun aRefreshKeepsThePreviousMethod() =
        assertEquals("google", signInMethod(null, "google", "email"))

    @Test fun fallsBackToTheAccountDefaultThenEmail() {
        assertEquals("google", signInMethod(null, null, "google"))
        assertEquals("email", signInMethod(null, null, null))
    }

    @Test fun parsesLinkedProvidersFromAppMetadata() {
        val r = Json { ignoreUnknownKeys = true }.decodeFromString<AuthResponse>(
            """{"access_token":"a","refresh_token":"r","user":{"id":"u","app_metadata":{"provider":"email","providers":["email","github","google"]}}}""",
        )
        assertEquals(3, r.user.appMetadata?.get("providers").toString().split(',').size)
    }

    @Test fun oldSavedSessionsStillDecode() {
        val s = Json { ignoreUnknownKeys = true }.decodeFromString<Session>(
            """{"accessToken":"a","refreshToken":"r","expiresAt":1,"userId":"u","email":"e"}""",
        )
        assertEquals("", s.method)
        assertEquals("google", signInMethod(null, s.method, "google"))
        assertEquals(emptyList<String>(), s.providers)
    }
}
