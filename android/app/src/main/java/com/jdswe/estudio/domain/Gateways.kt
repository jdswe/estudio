package com.jdswe.estudio.domain

import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.serialization.json.JsonElement
import kotlinx.serialization.json.JsonObject

/*
 * What the features need from the outside world, written as interfaces in the domain so ViewModels
 * depend on these and not on the data layer (ADR 0001). `data.Repository` implements all of them.
 */

/** The user's items on this phone (tasks, classes, habits, notes...) and their sync with the server. */
interface ItemStore {
    val syncState: StateFlow<SyncState>
    fun observe(kind: String): Flow<List<Item>>
    suspend fun get(id: String): Item?
    suspend fun list(kind: String): List<Item>
    /** Saves a new item, or replaces [id]; returns its id, or null when signed out. */
    suspend fun put(kind: String, data: JsonObject, id: String? = null): String?
    suspend fun patch(id: String, changes: Map<String, JsonElement>)
    suspend fun remove(id: String)
    /** Pushes local edits and pulls the server's; false when it failed. */
    suspend fun sync(): Boolean
}

/** Signing in and out, and the account itself. */
interface AuthGateway {
    val session: Flow<Session?>
    suspend fun signIn(email: String, password: String)
    /** False when the account must confirm its email before it gets a session. */
    suspend fun signUp(email: String, password: String, name: String): Boolean
    suspend fun recover(email: String)
    /** The provider's sign-in URL to open in the browser. */
    suspend fun startOAuth(provider: String): String
    suspend fun completeOAuth(code: String)
    suspend fun enabledProviders(): Set<String>
    /** False when unsynced edits would be lost; nothing is signed out then. */
    suspend fun signOut(): Boolean
    suspend fun deleteAccount(): Boolean
}

/** Username and profile photo (#17). */
interface ProfileGateway {
    suspend fun saveUsername(raw: String): UsernameResult
    /** Returns the stored photo's reference, or null when the upload failed. */
    suspend fun saveAvatar(bytes: ByteArray, mime: String): String?
    suspend fun removeAvatar(): Boolean
    suspend fun downloadAvatar(path: String): ByteArray?
}

/** Bit, the study assistant: the model behind it and the tools it may use on the user's items. */
interface BitGateway {
    suspend fun bit(messages: List<JsonObject>): JsonObject
    suspend fun applyTool(name: String, input: JsonObject): ToolResult
}
