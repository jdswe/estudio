package com.jdswe.estudio.feature.auth

import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import com.jdswe.estudio.domain.AuthGateway
import com.jdswe.estudio.domain.PendingAccountEditsException
import com.jdswe.estudio.domain.ServiceException
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.launch

enum class AuthMode { SignIn, SignUp, Recover }

enum class AuthError { Name, Email, Password, WeakPassword, Credentials, Network, PendingEdits, RateLimit, ConfirmEmail, Provider, EmailTaken, Unknown }

enum class AuthNotice { Confirmation, Recovery }

internal fun validateAuth(mode: AuthMode, name: String, email: String, password: String): AuthError? = when {
    mode == AuthMode.SignUp && name.trim().length > 40 -> AuthError.Name
    !email.trim().matches(EMAIL) -> AuthError.Email
    mode != AuthMode.Recover && password.isEmpty() -> AuthError.Password
    mode == AuthMode.SignUp && password.length < 8 -> AuthError.WeakPassword
    else -> null
}

private val EMAIL = Regex("""[^@\s]+@[^@\s.]+(?:\.[^@\s.]+)+""")

data class AuthState(
    val mode: AuthMode = AuthMode.SignIn,
    val busy: Boolean = false,
    val error: AuthError? = null,
    val notice: AuthNotice? = null,
    /** OAuth providers enabled in the Supabase project, e.g. `google`, `github`. */
    val providers: Set<String> = emptySet(),
)

class AuthViewModel(private val repo: AuthGateway) : ViewModel() {
    private val _state = MutableStateFlow(AuthState())
    val state = _state.asStateFlow()

    init {
        viewModelScope.launch {
            val enabled = repo.enabledProviders()
            _state.value = _state.value.copy(providers = enabled)
        }
    }

    fun select(mode: AuthMode) {
        if (!_state.value.busy) _state.value = AuthState(mode)
    }

    fun edit() {
        if (_state.value.error != null) _state.value = _state.value.copy(error = null)
    }

    fun submit(name: String, email: String, password: String) {
        val form = _state.value
        if (form.busy || form.notice != null) return
        val error = validateAuth(form.mode, name, email, password)
        if (error != null) {
            _state.value = form.copy(error = error)
            return
        }
        _state.value = form.copy(busy = true, error = null)
        viewModelScope.launch {
            try {
                val notice = when (form.mode) {
                    AuthMode.SignIn -> { repo.signIn(email, password); null }
                    AuthMode.SignUp -> if (repo.signUp(email, password, name)) null else AuthNotice.Confirmation
                    AuthMode.Recover -> { repo.recover(email); AuthNotice.Recovery }
                }
                if (notice == null) kotlinx.coroutines.delay(700)
                _state.value = form.copy(error = null, notice = notice)
            } catch (e: kotlinx.coroutines.CancellationException) {
                throw e
            } catch (e: Exception) {
                val reason = when (e) {
                    is PendingAccountEditsException -> AuthError.PendingEdits
                    is com.jdswe.estudio.data.remote.EmailTakenException -> AuthError.EmailTaken
                    is java.io.IOException -> AuthError.Network
                    is ServiceException -> when {
                        e.status == 429 -> AuthError.RateLimit
                        e.code == "email_not_confirmed" -> AuthError.ConfirmEmail
                        e.code == "weak_password" -> AuthError.WeakPassword
                        e.code == "email_address_invalid" -> AuthError.Email
                        form.mode == AuthMode.SignIn && e.status in listOf(400, 401) -> AuthError.Credentials
                        else -> AuthError.Unknown
                    }
                    else -> AuthError.Unknown
                }
                _state.value = form.copy(error = reason)
            }
        }
    }

    /** Opens the provider in the browser; [open] gets the authorize URL. */
    fun oauth(provider: String, open: (String) -> Unit) {
        if (_state.value.busy) return
        _state.value = _state.value.copy(busy = true, error = null)
        viewModelScope.launch {
            try {
                val url = repo.startOAuth(provider)
                open(url)
                _state.value = _state.value.copy(busy = false)
            } catch (e: kotlinx.coroutines.CancellationException) {
                throw e
            } catch (e: Exception) {
                _state.value = _state.value.copy(busy = false, error = AuthError.Provider)
            }
        }
    }

    /** Handles the deep-link result: cancel stays silent, any other failure shows the generic error. */
    fun oauthCallback(code: String?, error: String?) {
        if (_state.value.busy) return
        if (error != null) {
            val cancelled = error.contains("access_denied", true) || error.contains("cancel", true)
            _state.value = _state.value.copy(error = if (cancelled) null else AuthError.Provider)
            return
        }
        if (code == null) return
        _state.value = _state.value.copy(busy = true, error = null)
        viewModelScope.launch {
            try {
                repo.completeOAuth(code)
                kotlinx.coroutines.delay(700)
                _state.value = _state.value.copy(busy = false)
            } catch (e: kotlinx.coroutines.CancellationException) {
                throw e
            } catch (e: Exception) {
                _state.value = _state.value.copy(busy = false, error = AuthError.Provider)
            }
        }
    }
}
