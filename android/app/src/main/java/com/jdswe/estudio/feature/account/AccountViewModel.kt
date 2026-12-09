package com.jdswe.estudio.feature.account

import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import com.jdswe.estudio.domain.AuthGateway
import com.jdswe.estudio.domain.ItemStore
import com.jdswe.estudio.domain.ProfileGateway
import com.jdswe.estudio.domain.SETTINGS_ID
import com.jdswe.estudio.domain.Settings
import com.jdswe.estudio.domain.SyncState
import com.jdswe.estudio.domain.UsernameResult
import com.jdswe.estudio.domain.settings
import com.jdswe.estudio.ui.stateOf
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.launch
import kotlinx.serialization.json.JsonObject
import kotlinx.serialization.json.JsonPrimitive

enum class DeleteState { Idle, Running, Failed }

/**
 * The account screen: profile (#17), preferences, sync, signing out and deleting the account.
 * [signOutAction] and [deleteAccountAction] come from the app, which also resets the session state;
 * [rememberPhoto] keeps a saved photo on this phone so it shows offline.
 */
class AccountViewModel(
    private val store: ItemStore,
    auth: AuthGateway,
    private val profile: ProfileGateway,
    private val signOutAction: suspend () -> Boolean,
    private val deleteAccountAction: suspend () -> Boolean = { false },
    private val rememberPhoto: suspend (ref: String, bytes: ByteArray) -> Unit = { _, _ -> },
) : ViewModel() {
    val session = stateOf(auth.session, null)
    val settings: StateFlow<Settings> = stateOf(store.settings(), Settings())
    val syncState: StateFlow<SyncState> = store.syncState

    fun sync() = viewModelScope.launch { store.sync() }

    // ---------- profile (#17) ----------
    private val _profileBusy = MutableStateFlow(false)
    val profileBusy: StateFlow<Boolean> = _profileBusy
    private val _usernameResult = MutableStateFlow<UsernameResult?>(null)
    val usernameResult: StateFlow<UsernameResult?> = _usernameResult

    fun saveUsername(raw: String) = viewModelScope.launch {
        _profileBusy.value = true
        _usernameResult.value = profile.saveUsername(raw)
        _profileBusy.value = false
    }

    fun clearUsernameResult() { _usernameResult.value = null }

    /** [bytes] is the already resized WebP; returns false when the upload failed. */
    suspend fun savePhoto(bytes: ByteArray): Boolean {
        _profileBusy.value = true
        try {
            val ref = profile.saveAvatar(bytes, "image/webp") ?: return false
            rememberPhoto(ref, bytes)
            return true
        } finally { _profileBusy.value = false }
    }

    suspend fun removePhoto(): Boolean {
        _profileBusy.value = true
        try { return profile.removeAvatar() } finally { _profileBusy.value = false }
    }

    fun setProfileBackground(background: String) = viewModelScope.launch {
        val current = store.get(SETTINGS_ID)?.data ?: JsonObject(emptyMap())
        val updated = JsonObject(current + ("profileBackground" to JsonPrimitive(background)))
        store.put("setting", updated, SETTINGS_ID)
        store.sync()
    }

    // ---------- leaving ----------
    private val _signOutBlocked = MutableStateFlow(false)
    val signOutBlocked = _signOutBlocked.asStateFlow()

    fun signOut() = viewModelScope.launch { _signOutBlocked.value = !signOutAction() }

    private val _deleting = MutableStateFlow(DeleteState.Idle)
    val deleting = _deleting.asStateFlow()

    fun deleteAccount() = viewModelScope.launch {
        _deleting.value = DeleteState.Running
        _deleting.value = if (deleteAccountAction()) DeleteState.Idle else DeleteState.Failed
    }
}
