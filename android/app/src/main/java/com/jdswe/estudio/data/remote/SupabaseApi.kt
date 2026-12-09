package com.jdswe.estudio.data.remote

import com.jdswe.estudio.BuildConfig
import com.jdswe.estudio.domain.ServiceException
import io.ktor.client.HttpClient
import io.ktor.client.engine.okhttp.OkHttp
import io.ktor.client.plugins.HttpTimeout
import io.ktor.client.plugins.contentnegotiation.ContentNegotiation
import io.ktor.client.request.HttpRequestBuilder
import io.ktor.client.request.get
import io.ktor.client.statement.readRawBytes
import io.ktor.client.request.delete
import io.ktor.client.request.header
import io.ktor.client.request.parameter
import io.ktor.client.request.post
import io.ktor.client.request.setBody
import io.ktor.client.statement.HttpResponse
import io.ktor.client.statement.bodyAsText
import io.ktor.http.ContentType
import io.ktor.http.contentType
import io.ktor.http.encodeURLParameter
import io.ktor.http.isSuccess
import io.ktor.serialization.kotlinx.json.json
import kotlinx.serialization.SerialName
import kotlinx.serialization.Serializable
import kotlinx.serialization.json.Json
import kotlinx.serialization.json.booleanOrNull
import kotlinx.serialization.json.buildJsonObject
import kotlinx.serialization.json.put
import kotlinx.serialization.json.JsonObject
import kotlinx.serialization.json.JsonPrimitive
import kotlinx.serialization.json.jsonObject
import kotlinx.serialization.json.jsonPrimitive

@Serializable
data class AuthUser(
    val id: String,
    val email: String? = null,
    @SerialName("user_metadata") val metadata: JsonObject? = null,
    /** Supabase puts the linked sign-in methods here (`providers`). */
    @SerialName("app_metadata") val appMetadata: JsonObject? = null,
)

@Serializable
data class AuthResponse(
    @SerialName("access_token") val accessToken: String,
    @SerialName("refresh_token") val refreshToken: String,
    @SerialName("expires_in") val expiresIn: Long = 3600,
    val user: AuthUser,
)

/** One row of `public.items`, as the REST API sends and receives it. */
@Serializable
data class ItemRow(
    val id: String,
    @SerialName("user_id") val userId: String,
    val kind: String,
    val data: JsonObject,
    val deleted: Boolean = false,
    @SerialName("updated_at") val updatedAt: String,
    /** Which account the row belongs to: email, google or github (#187). */
    val space: String = "email",
)

class EmailTakenException : Exception("Email already used by another sign-in method")

class ApiException(message: String, status: Int, code: String? = null) : ServiceException(message, status, code)

/** Thin client for Supabase Auth and the `items` table, mirroring what the web app does. */
class SupabaseApi(
    private val baseUrl: String = BuildConfig.SUPABASE_URL,
    private val apiKey: String = BuildConfig.SUPABASE_KEY,
) {
    val json = Json { ignoreUnknownKeys = true; explicitNulls = false }

    private val http = HttpClient(OkHttp) {
        expectSuccess = false
        install(ContentNegotiation) { json(json) }
        install(HttpTimeout) { requestTimeoutMillis = 30_000; connectTimeoutMillis = 15_000 }
    }

    private fun HttpRequestBuilder.keys(token: String? = null) {
        header("apikey", apiKey)
        token?.let { header("Authorization", "Bearer $it") }
    }

    private suspend fun HttpResponse.ensureOk(): HttpResponse {
        if (status.isSuccess()) return this
        val text = bodyAsText()
        val msg = runCatching {
            val o = json.parseToJsonElement(text).jsonObject
            listOf("msg", "error_description", "message", "error").firstNotNullOfOrNull { o[it]?.jsonPrimitive?.content }
        }.getOrNull()
        val code = runCatching {
            val o = json.parseToJsonElement(text).jsonObject
            (o["error_code"] ?: o["code"])?.jsonPrimitive?.content // auth uses error_code, PostgREST code
        }.getOrNull()
        throw ApiException(msg ?: "Error ${status.value}", status.value, code)
    }

    suspend fun signIn(email: String, password: String): AuthResponse =
        http.post("$baseUrl/auth/v1/token") {
            keys(); parameter("grant_type", "password")
            contentType(ContentType.Application.Json)
            setBody(mapOf("email" to email, "password" to password))
        }.ensureOk().let { json.decodeFromString(AuthResponse.serializer(), it.bodyAsText()) }

    // Confirmation and recovery links open the web client, which handles the auth callback.
    private val authRedirect = "https://jdswe.github.io/estudio/"

    suspend fun signUp(email: String, password: String, name: String): AuthResponse? {
        val response = http.post("$baseUrl/auth/v1/signup") {
            keys()
            parameter("redirect_to", authRedirect)
            contentType(ContentType.Application.Json)
            setBody(buildJsonObject {
                put("email", email)
                put("password", password)
                put("data", buildJsonObject { put("name", name) })
            })
        }.ensureOk()
        val body = json.parseToJsonElement(response.bodyAsText()).jsonObject
        // A sign-up for an address Supabase already knows (a Google or GitHub account with this
        // email) comes back as a user without identities: the email account must use recovery.
        val identities = (body["user"] as? JsonObject ?: body)["identities"] as? kotlinx.serialization.json.JsonArray
        if (identities != null && identities.isEmpty()) throw EmailTakenException()
        return if ("access_token" in body) json.decodeFromJsonElement(AuthResponse.serializer(), body) else null
    }

    suspend fun recover(email: String) {
        http.post("$baseUrl/auth/v1/recover") {
            keys()
            parameter("redirect_to", authRedirect)
            contentType(ContentType.Application.Json)
            setBody(mapOf("email" to email))
        }.ensureOk()
    }

    /** Providers enabled in the Supabase project (public settings endpoint, anon key only). */
    suspend fun oauthProviders(): Set<String> {
        val body = http.get("$baseUrl/auth/v1/settings") { keys() }.ensureOk().bodyAsText()
        val external = runCatching { json.parseToJsonElement(body).jsonObject["external"]?.jsonObject }.getOrNull()
            ?: return emptySet()
        return external.filterValues { it.jsonPrimitive.booleanOrNull == true }.keys
    }

    fun oauthUrl(provider: String, redirectTo: String, challenge: String): String =
        "$baseUrl/auth/v1/authorize?provider=${provider.encodeURLParameter()}" +
            "&redirect_to=${redirectTo.encodeURLParameter()}" +
            "&code_challenge=${challenge.encodeURLParameter()}&code_challenge_method=s256"

    suspend fun exchangeOAuthCode(code: String, verifier: String): AuthResponse =
        http.post("$baseUrl/auth/v1/token") {
            keys(); parameter("grant_type", "pkce")
            contentType(ContentType.Application.Json)
            setBody(mapOf("auth_code" to code, "code_verifier" to verifier))
        }.ensureOk().let { json.decodeFromString(AuthResponse.serializer(), it.bodyAsText()) }

    suspend fun refresh(refreshToken: String): AuthResponse =
        http.post("$baseUrl/auth/v1/token") {
            keys(); parameter("grant_type", "refresh_token")
            contentType(ContentType.Application.Json)
            setBody(mapOf("refresh_token" to refreshToken))
        }.ensureOk().let { json.decodeFromString(AuthResponse.serializer(), it.bodyAsText()) }

    suspend fun signOut(token: String) {
        // Best effort: the local session is cleared even if the server is unreachable.
        try { http.post("$baseUrl/auth/v1/logout") { keys(token) } } catch (_: Exception) { }
    }

    /** Upsert rows; the primary key is (user_id, id) so this is idempotent. */
    suspend fun push(token: String, rows: List<ItemRow>) {
        if (rows.isEmpty()) return
        http.post("$baseUrl/rest/v1/items") {
            keys(token)
            parameter("on_conflict", "user_id,space,id")
            header("Prefer", "resolution=merge-duplicates,return=minimal")
            contentType(ContentType.Application.Json)
            setBody(rows)
        }.ensureOk()
    }

    /** Rows changed after [since] (ISO-8601), oldest first. RLS only returns the caller's rows. */
    suspend fun pull(token: String, since: String, space: String): List<ItemRow> =
        http.get("$baseUrl/rest/v1/items") {
            keys(token)
            parameter("select", "*")
            parameter("space", "eq.$space")
            parameter("updated_at", "gt.$since")
            parameter("order", "updated_at.asc")
            parameter("limit", 5000)
        }.ensureOk().let { json.decodeFromString(kotlinx.serialization.builtins.ListSerializer(ItemRow.serializer()), it.bodyAsText()) }

    /** Deletes the account and all its rows on the server (#26). The word guards against stray calls. */
    suspend fun deleteAccount(token: String, space: String) {
        val text = http.post("$baseUrl/functions/v1/delete-account") {
            keys(token)
            contentType(ContentType.Application.Json)
            setBody(mapOf("confirm" to "DELETE", "space" to space))
        }.ensureOk().bodyAsText()
        val deleted = runCatching { json.parseToJsonElement(text).jsonObject["deleted"]?.jsonPrimitive?.booleanOrNull }.getOrNull()
        if (deleted != true) throw IllegalStateException("Account was not deleted")
    }

    // ---------- profile (#17) ----------

    /** Claims [username] for this account. A taken name fails with code 23505, an invalid one with 23514. */
    suspend fun setUsername(token: String, userId: String, space: String, username: String) {
        http.post("$baseUrl/rest/v1/profiles") {
            keys(token)
            parameter("on_conflict", "user_id,space")
            header("Prefer", "resolution=merge-duplicates,return=minimal")
            contentType(ContentType.Application.Json)
            setBody(buildJsonObject { put("user_id", userId); put("space", space); put("username", username) })
        }.ensureOk()
    }

    /** Private photo at avatars/<user id>/<space>.webp; only the owner can read or write it. */
    suspend fun uploadAvatar(token: String, path: String, bytes: ByteArray, mime: String) {
        http.post("$baseUrl/storage/v1/object/avatars/$path") {
            keys(token)
            header("x-upsert", "true")
            header("Cache-Control", "no-cache")
            contentType(ContentType.parse(mime))
            setBody(bytes)
        }.ensureOk()
    }

    suspend fun downloadAvatar(token: String, path: String): ByteArray =
        http.get("$baseUrl/storage/v1/object/authenticated/avatars/$path") { keys(token) }.ensureOk().readRawBytes()

    suspend fun removeAvatar(token: String, path: String) {
        val r = http.delete("$baseUrl/storage/v1/object/avatars/$path") { keys(token) }
        if (r.status.value != 404) r.ensureOk()
    }

    /** Calls the same `bit` Edge Function as the web. On HTTP errors the JSON comes back with `_status`. */
    suspend fun bit(token: String, body: JsonObject): JsonObject {
        val response = http.post("$baseUrl/functions/v1/bit") {
            keys(token)
            contentType(ContentType.Application.Json)
            setBody(body)
        }
        val text = response.bodyAsText()
        val parsed = runCatching { json.parseToJsonElement(text).jsonObject }.getOrElse { JsonObject(emptyMap()) }
        return if (response.status.isSuccess()) parsed
        else JsonObject(parsed + ("_status" to JsonPrimitive(response.status.value)))
    }
}
