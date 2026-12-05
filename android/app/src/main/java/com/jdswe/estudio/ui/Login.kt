package com.jdswe.estudio.ui

import androidx.activity.compose.LocalActivity
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.foundation.text.input.TextFieldState
import androidx.compose.foundation.text.input.TextObfuscationMode
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.outlined.*
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalSoftwareKeyboardController
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.ImeAction
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import kotlinx.coroutines.flow.drop
import com.jdswe.estudio.MainActivity
import com.jdswe.estudio.R

@Composable
fun LoginScreen(vm: AuthViewModel, signedIn: Boolean) {
    val state by vm.state.collectAsState()
    val activity = LocalActivity.current as? MainActivity
    val lang = currentLocale().language
    var name by rememberSaveable { mutableStateOf("") }
    var email by rememberSaveable { mutableStateOf("") }
    val password = remember(state.mode, state.notice) { TextFieldState() }
    var reveal by remember(state.mode) { mutableStateOf(false) }
    val keyboard = LocalSoftwareKeyboardController.current
    val submit = {
        keyboard?.hide()
        vm.submit(name, email, password.text.toString())
    }
    LaunchedEffect(password) { snapshotFlow { password.text.toString() }.drop(1).collect { vm.edit() } }
    val mood = when {
        signedIn || state.notice != null -> BitMood.Happy
        state.error != null -> BitMood.Worried
        else -> BitMood.Idle
    }
    val action = when (state.mode) {
        AuthMode.SignIn -> R.string.sign_in
        AuthMode.SignUp -> R.string.auth_create
        AuthMode.Recover -> R.string.auth_send
    }
    if (signedIn) {
        Column(Modifier.fillMaxSize().systemBarsPadding(), verticalArrangement = Arrangement.Center,
            horizontalAlignment = Alignment.CenterHorizontally) {
            Bit(BitMood.Happy, Modifier.size(128.dp))
            Text(stringResource(R.string.login_title), style = MaterialTheme.typography.headlineSmall)
        }
        return
    }
    Box(Modifier.fillMaxSize().systemBarsPadding().imePadding(), contentAlignment = Alignment.TopCenter) {
        Column(
            Modifier.widthIn(max = 520.dp).fillMaxWidth().verticalScroll(rememberScrollState()).padding(16.dp),
            verticalArrangement = Arrangement.spacedBy(12.dp),
        ) {
            AuthHero(mood)
            Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.End) {
                listOf("en", "es", "pt").forEach { tag ->
                    FilterChip(
                        selected = lang == tag, onClick = { activity?.changeLanguage(tag) },
                        label = { Text(tag.uppercase(java.util.Locale.ROOT)) }, enabled = !state.busy,
                    )
                    Spacer(Modifier.width(4.dp))
                }
            }
            if (state.notice != null) {
                Text(stringResource(R.string.auth_check), style = MaterialTheme.typography.headlineSmall)
                Text(stringResource(if (state.notice == AuthNotice.Recovery) R.string.auth_reset_sent else R.string.auth_confirm_sent))
                TextButton({ vm.select(AuthMode.SignIn) }) { Text(stringResource(R.string.auth_back)) }
            } else {
                Text(stringResource(when (state.mode) {
                    AuthMode.SignIn -> R.string.login_title
                    AuthMode.SignUp -> R.string.auth_create
                    AuthMode.Recover -> R.string.auth_forgot
                }), style = MaterialTheme.typography.headlineSmall, fontWeight = FontWeight.Bold)
                if (state.mode != AuthMode.Recover) {
                    SingleChoiceSegmentedButtonRow(Modifier.fillMaxWidth()) {
                        listOf(AuthMode.SignIn, AuthMode.SignUp).forEachIndexed { index, mode ->
                            SegmentedButton(
                                selected = state.mode == mode, onClick = { vm.select(mode) },
                                shape = SegmentedButtonDefaults.itemShape(index, 2), enabled = !state.busy,
                            ) { Text(stringResource(if (index == 0) R.string.sign_in else R.string.auth_create)) }
                        }
                    }
                }
                if (state.mode == AuthMode.SignUp) {
                    AuthField(name, { name = it; vm.edit() }, R.string.auth_name, KeyboardType.Text,
                        state.error == AuthError.Name, R.string.auth_name_error, !state.busy)
                }
                val emailError = state.error in listOf(AuthError.Email, AuthError.ConfirmEmail, AuthError.PendingEdits) ||
                    (state.mode == AuthMode.Recover && state.error != null)
                AuthField(email, { email = it; vm.edit() }, R.string.email, KeyboardType.Email,
                    emailError, errorText(state.error), !state.busy,
                    if (state.mode == AuthMode.Recover) ImeAction.Done else ImeAction.Next,
                    onDone = if (state.mode == AuthMode.Recover) submit else null)
                if (state.mode != AuthMode.Recover) {
                    val passwordError = state.error != null && !emailError && state.error != AuthError.Name
                    OutlinedSecureTextField(
                        state = password, modifier = Modifier.fillMaxWidth(), enabled = !state.busy,
                        label = { Text(stringResource(R.string.password)) },
                        isError = passwordError,
                        supportingText = if (passwordError) ({ Text(stringResource(errorText(state.error))) }) else null,
                        textObfuscationMode = if (reveal) TextObfuscationMode.Visible else TextObfuscationMode.Hidden,
                        trailingIcon = { IconButton({ reveal = !reveal }) {
                            Icon(if (reveal) Icons.Outlined.VisibilityOff else Icons.Outlined.Visibility,
                                stringResource(if (reveal) R.string.auth_hide else R.string.show_password))
                        } },
                        keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Password, imeAction = ImeAction.Done),
                        onKeyboardAction = { submit() },
                    )
                }
                if (state.mode == AuthMode.SignIn) {
                    TextButton({ vm.select(AuthMode.Recover) }, Modifier.align(Alignment.End), enabled = !state.busy) {
                        Text(stringResource(R.string.auth_forgot))
                    }
                }
                Button(submit, Modifier.fillMaxWidth().heightIn(min = 50.dp), enabled = !state.busy,
                    shape = RoundedCornerShape(12.dp)) {
                    if (state.busy) CircularProgressIndicator(Modifier.size(20.dp), strokeWidth = 2.dp)
                    else Text(stringResource(action))
                }
                if (state.mode == AuthMode.Recover) TextButton({ vm.select(AuthMode.SignIn) }, enabled = !state.busy) {
                    Text(stringResource(R.string.auth_back))
                }
            }
        }
    }
}

@Composable
private fun AuthField(value: String, change: (String) -> Unit, label: Int, type: KeyboardType,
                      invalid: Boolean, message: Int, enabled: Boolean, ime: ImeAction = ImeAction.Next,
                      onDone: (() -> Unit)? = null) {
    OutlinedTextField(
        value, change, Modifier.fillMaxWidth(), enabled = enabled, singleLine = true,
        label = { Text(stringResource(label)) }, isError = invalid,
        supportingText = if (invalid) ({ Text(stringResource(message)) }) else null,
        keyboardOptions = KeyboardOptions(keyboardType = type, imeAction = ime),
        keyboardActions = androidx.compose.foundation.text.KeyboardActions(onDone = { onDone?.invoke() }),
    )
}

private fun errorText(error: AuthError?) = when (error) {
    AuthError.Name -> R.string.auth_name_error
    AuthError.Email -> R.string.auth_email_error
    AuthError.Password -> R.string.auth_password_error
    AuthError.WeakPassword -> R.string.auth_strength
    AuthError.Credentials -> R.string.err_credentials
    AuthError.Network -> R.string.err_network
    AuthError.PendingEdits -> R.string.err_pending_owner
    AuthError.RateLimit -> R.string.auth_wait
    AuthError.ConfirmEmail -> R.string.auth_confirm_first
    else -> R.string.err_unknown
}

@Composable
private fun AuthHero(mood: BitMood) {
    Column(
        Modifier.fillMaxWidth().background(
            Brush.linearGradient(listOf(Color(0xFF19142F), Color(0xFF382368), Color(0xFF473388))),
            RoundedCornerShape(20.dp),
        ).padding(18.dp),
        verticalArrangement = Arrangement.spacedBy(6.dp),
    ) {
        Row(verticalAlignment = Alignment.CenterVertically) {
            Icon(Icons.Outlined.School, null, Modifier.size(30.dp).background(Color(0xFF7661D8), RoundedCornerShape(8.dp)).padding(5.dp), tint = Color.White)
            Spacer(Modifier.width(8.dp))
            Text(stringResource(R.string.app_name), color = Color.White, fontWeight = FontWeight.Bold)
        }
        Row(verticalAlignment = Alignment.CenterVertically) {
            Text(stringResource(R.string.auth_head), Modifier.weight(1f), color = Color.White,
                fontSize = 24.sp, lineHeight = 27.sp, fontWeight = FontWeight.Bold)
            Bit(mood, Modifier.size(72.dp))
        }
        listOf(Icons.Outlined.AccessTime to R.string.auth_focus, Icons.Outlined.CalendarToday to R.string.auth_calendar,
            Icons.Outlined.CheckCircle to R.string.auth_tasks).forEach { (icon, label) ->
            Row(verticalAlignment = Alignment.CenterVertically) {
                Icon(icon, null, Modifier.size(15.dp), tint = Color(0xFFD8CAFF))
                Spacer(Modifier.width(8.dp))
                Text(stringResource(label), color = Color(0xFFF0EBFF), fontSize = 13.sp, lineHeight = 17.sp)
            }
        }
    }
}
