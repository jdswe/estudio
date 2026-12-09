package com.jdswe.estudio.data.auth

import android.content.Context
import android.security.keystore.KeyGenParameterSpec
import android.security.keystore.KeyProperties
import android.util.Base64
import androidx.datastore.preferences.core.edit
import androidx.datastore.preferences.core.stringPreferencesKey
import androidx.datastore.preferences.preferencesDataStore
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.first
import kotlinx.coroutines.flow.map
import kotlinx.serialization.Serializable
import kotlinx.serialization.json.Json
import java.security.KeyStore
import javax.crypto.Cipher
import javax.crypto.KeyGenerator
import javax.crypto.SecretKey
import javax.crypto.spec.GCMParameterSpec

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

private val Context.store by preferencesDataStore("session")

/**
 * Keeps the Supabase session encrypted at rest with an AES-GCM key that lives in the
 * Android Keystore (it never leaves secure hardware where available).
 */
class SessionStore(private val context: Context) {
    private val sessionKey = stringPreferencesKey("session")
    private val pendingOwnerKey = stringPreferencesKey("pending_owner")
    private val lastPullKey = stringPreferencesKey("last_pull")
    private val oauthKey = stringPreferencesKey("oauth_verifier")
    private val json = Json { ignoreUnknownKeys = true }

    val session: Flow<Session?> = context.store.data.map { prefs ->
        prefs[sessionKey]?.let { runCatching { json.decodeFromString<Session>(Crypto.decrypt(it)) }.getOrNull() }
    }

    suspend fun current(): Session? = session.first()

    suspend fun save(s: Session) {
        val enc = Crypto.encrypt(json.encodeToString(Session.serializer(), s))
        context.store.edit {
            it[sessionKey] = enc
            it.remove(pendingOwnerKey)
        }
    }

    suspend fun pendingOwner(): String? = context.store.data.first()[pendingOwnerKey]

    suspend fun requireSignIn(userId: String) {
        context.store.edit {
            it.remove(sessionKey)
            it[pendingOwnerKey] = userId
        }
    }

    suspend fun lastPull(): String = context.store.data.first()[lastPullKey] ?: EPOCH

    suspend fun setLastPull(value: String) {
        context.store.edit { it[lastPullKey] = value }
    }

    suspend fun saveOAuthVerifier(value: String) {
        context.store.edit { it[oauthKey] = value }
    }

    /** Single use: reading the verifier removes it, so a replayed callback cannot reuse it. */
    suspend fun takeOAuthVerifier(): String? {
        var value: String? = null
        context.store.edit { prefs -> value = prefs[oauthKey]; prefs.remove(oauthKey) }
        return value
    }

    suspend fun clear() {
        context.store.edit { it.clear() }
    }

    companion object {
        const val EPOCH = "1970-01-01T00:00:00Z"
    }
}

private object Crypto {
    private const val ALIAS = "estudio_session"
    private const val TRANSFORMATION = "AES/GCM/NoPadding"

    private fun key(): SecretKey {
        val ks = KeyStore.getInstance("AndroidKeyStore").apply { load(null) }
        (ks.getEntry(ALIAS, null) as? KeyStore.SecretKeyEntry)?.let { return it.secretKey }
        val gen = KeyGenerator.getInstance(KeyProperties.KEY_ALGORITHM_AES, "AndroidKeyStore")
        gen.init(
            KeyGenParameterSpec.Builder(ALIAS, KeyProperties.PURPOSE_ENCRYPT or KeyProperties.PURPOSE_DECRYPT)
                .setBlockModes(KeyProperties.BLOCK_MODE_GCM)
                .setEncryptionPaddings(KeyProperties.ENCRYPTION_PADDING_NONE)
                .setKeySize(256)
                .build(),
        )
        return gen.generateKey()
    }

    fun encrypt(plain: String): String {
        val c = Cipher.getInstance(TRANSFORMATION).apply { init(Cipher.ENCRYPT_MODE, key()) }
        val out = c.iv + c.doFinal(plain.toByteArray())
        return Base64.encodeToString(out, Base64.NO_WRAP)
    }

    fun decrypt(encoded: String): String {
        val raw = Base64.decode(encoded, Base64.NO_WRAP)
        val c = Cipher.getInstance(TRANSFORMATION)
        c.init(Cipher.DECRYPT_MODE, key(), GCMParameterSpec(128, raw, 0, 12))
        return String(c.doFinal(raw, 12, raw.size - 12))
    }
}
