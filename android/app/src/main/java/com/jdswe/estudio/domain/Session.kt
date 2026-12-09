package com.jdswe.estudio.domain

import kotlinx.serialization.Serializable

/** The signed-in account on this phone. Saved encrypted by the data layer. */
@Serializable
data class Session(
    val accessToken: String,
    val refreshToken: String,
    /** Epoch millis when [accessToken] expires. */
    val expiresAt: Long,
    val userId: String,
    val email: String,
    val name: String = "",
    /** How this session started: email, google or github; blank for sessions saved before #173. */
    val method: String = "",
    /** Every sign-in method linked to the account; they all open this same account. */
    val providers: List<String> = emptyList(),
) {
    /** The account this session reads and writes: its sign-in method. */
    val space: String get() = method.takeIf { it in setOf("email", "google", "github") } ?: "email"
}
