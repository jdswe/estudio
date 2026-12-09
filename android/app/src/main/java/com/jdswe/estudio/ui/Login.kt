package com.jdswe.estudio.ui

import androidx.activity.compose.LocalActivity
import android.content.Intent
import androidx.compose.animation.animateContentSize
import androidx.compose.animation.core.animateDpAsState
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.selection.selectable
import androidx.compose.foundation.selection.selectableGroup
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.foundation.text.input.TextFieldState
import androidx.compose.foundation.text.input.TextObfuscationMode
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.outlined.ArrowForward
import androidx.compose.material.icons.outlined.*
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.graphics.luminance
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.LocalSoftwareKeyboardController
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.disabled
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.text.input.ImeAction
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.core.net.toUri
import kotlinx.coroutines.flow.drop
import com.jdswe.estudio.MainActivity
import com.jdswe.estudio.R

@OptIn(ExperimentalLayoutApi::class)
@Composable
fun LoginScreen(vm: AuthViewModel, signedIn: Boolean) {
    val state by vm.state.collectAsState()
    val activity = LocalActivity.current as? MainActivity
    val context = LocalContext.current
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
    val colors = MaterialTheme.colorScheme
    val dark = colors.background.luminance() < 0.5f
    if (signedIn) {
        Column(Modifier.fillMaxSize().systemBarsPadding(), verticalArrangement = Arrangement.Center,
            horizontalAlignment = Alignment.CenterHorizontally) {
            Bit(BitMood.Happy, Modifier.size(128.dp))
            Text(stringResource(R.string.login_title), style = MaterialTheme.typography.headlineSmall)
        }
        return
    }
    val imeVisible = WindowInsets.isImeVisible
    BoxWithConstraints(
        Modifier.fillMaxSize()
            .systemBarsPadding()
            .imePadding(),
        contentAlignment = Alignment.TopCenter,
    ) {
        AppBackdrop(Modifier.matchParentSize())
        val viewportHeight = maxHeight
        Column(
            Modifier.fillMaxSize().verticalScroll(rememberScrollState()),
            horizontalAlignment = Alignment.CenterHorizontally,
        ) {
            // One composition: brand and Bit on top, the form anchored to the bottom within thumb reach.
            Column(
                Modifier.widthIn(max = 480.dp).fillMaxWidth().heightIn(min = viewportHeight),
                verticalArrangement = Arrangement.SpaceBetween,
            ) {
                Column {
                    AuthTopBar(lang, enabled = !state.busy) { activity?.changeLanguage(it) }
                    AuthHero(mood, state.mode, compact = imeVisible)
                }
                Surface(
                    modifier = Modifier.fillMaxWidth().animateContentSize(),
                    shape = RoundedCornerShape(topStart = 28.dp, topEnd = 28.dp, bottomStart = 28.dp, bottomEnd = 28.dp),
                    color = if (dark) Color(0xFF1E1D30) else Color.White,
                    contentColor = colors.onSurface,
                    tonalElevation = 2.dp,
                    border = BorderStroke(1.dp, colors.outlineVariant.copy(alpha = 0.6f)),
                ) {
                    Column(
                        Modifier.padding(horizontal = 20.dp, vertical = 22.dp),
                        verticalArrangement = Arrangement.spacedBy(12.dp),
                    ) {
                        if (state.notice != null) {
                            Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                                Icon(Icons.Outlined.CheckCircle, null, tint = colors.primary, modifier = Modifier.size(28.dp))
                                Text(stringResource(R.string.auth_check), style = MaterialTheme.typography.titleLarge, fontWeight = FontWeight.Bold)
                            }
                            Text(
                                stringResource(if (state.notice == AuthNotice.Recovery) R.string.auth_reset_sent else R.string.auth_confirm_sent),
                                color = colors.onSurfaceVariant,
                            )
                            PrimaryAction(R.string.auth_back, busy = false) { vm.select(AuthMode.SignIn) }
                        } else {
                            if (state.mode == AuthMode.SignUp) {
                                AuthField(
                                    name, { name = it; vm.edit() }, R.string.auth_name, Icons.Outlined.Person,
                                    KeyboardType.Text, state.error == AuthError.Name, R.string.auth_name_error, !state.busy,
                                )
                            }
                            val emailError = state.error in listOf(AuthError.Email, AuthError.ConfirmEmail, AuthError.PendingEdits) ||
                                (state.mode == AuthMode.Recover && state.error != null)
                            AuthField(
                                email, { email = it; vm.edit() }, R.string.email, Icons.Outlined.Email,
                                KeyboardType.Email, emailError, errorText(state.error), !state.busy,
                                if (state.mode == AuthMode.Recover) ImeAction.Done else ImeAction.Next,
                                onDone = if (state.mode == AuthMode.Recover) submit else null,
                            )
                            if (state.mode != AuthMode.Recover) {
                                val passwordError = state.error != null && !emailError && state.error != AuthError.Name
                                OutlinedSecureTextField(
                                    state = password,
                                    modifier = Modifier.fillMaxWidth(),
                                    enabled = !state.busy,
                                    label = { Text(stringResource(R.string.password)) },
                                    leadingIcon = { Icon(Icons.Outlined.Lock, null) },
                                    isError = passwordError,
                                    supportingText = if (passwordError) ({ Text(stringResource(errorText(state.error))) }) else null,
                                    colors = fieldColors(),
                                    textObfuscationMode = if (reveal) TextObfuscationMode.Visible else TextObfuscationMode.Hidden,
                                    trailingIcon = {
                                        IconButton({ reveal = !reveal }) {
                                            Icon(
                                                if (reveal) Icons.Outlined.VisibilityOff else Icons.Outlined.Visibility,
                                                stringResource(if (reveal) R.string.auth_hide else R.string.show_password),
                                            )
                                        }
                                    },
                                    keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Password, imeAction = ImeAction.Done),
                                    onKeyboardAction = { submit() },
                                    shape = RoundedCornerShape(16.dp),
                                )
                            }
                            if (state.mode == AuthMode.SignIn) {
                                TextButton(
                                    { vm.select(AuthMode.Recover) },
                                    Modifier.align(Alignment.End).heightIn(min = 48.dp),
                                    enabled = !state.busy,
                                ) { Text(stringResource(R.string.auth_forgot)) }
                            }
                            PrimaryAction(action, busy = state.busy, onClick = submit)
                            ModeSwitch(state.mode, enabled = !state.busy, onSelect = vm::select)
                            val enabledProviders = listOf("google", "github").filter { it in state.providers }
                            if (state.mode != AuthMode.Recover && enabledProviders.isNotEmpty()) {
                                OrDivider()
                                val open: (String) -> Unit = { url -> context.startActivity(Intent(Intent.ACTION_VIEW, url.toUri())) }
                                if ("google" in enabledProviders) OAuthButton(R.string.auth_continue_google, R.drawable.ic_google, state.busy, colorful = true) { vm.oauth("google", open) }
                                if ("github" in enabledProviders) OAuthButton(R.string.auth_continue_github, R.drawable.ic_github, state.busy) { vm.oauth("github", open) }
                            }
                        }
                    }
                }
            }
        }
    }
}

@Composable
private fun fieldColors() = OutlinedTextFieldDefaults.colors(
    unfocusedContainerColor = MaterialTheme.colorScheme.surfaceVariant.copy(alpha = 0.5f),
    focusedContainerColor = MaterialTheme.colorScheme.surfaceVariant.copy(alpha = 0.5f),
    disabledContainerColor = MaterialTheme.colorScheme.surfaceVariant.copy(alpha = 0.3f),
    errorContainerColor = MaterialTheme.colorScheme.errorContainer,
)

@Composable
private fun PrimaryAction(label: Int, busy: Boolean, onClick: () -> Unit) {
    Button(
        onClick = onClick,
        modifier = Modifier.fillMaxWidth().height(56.dp),
        enabled = !busy,
        shape = RoundedCornerShape(16.dp),
    ) {
        if (busy) {
            CircularProgressIndicator(Modifier.size(22.dp), strokeWidth = 2.dp)
        } else {
            Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                Text(stringResource(label), fontWeight = FontWeight.SemiBold, fontSize = 16.sp)
                Icon(Icons.AutoMirrored.Outlined.ArrowForward, null, modifier = Modifier.size(18.dp))
            }
        }
    }
}

/** Switching mode is secondary: a sentence with a link, not a second set of tabs. */
@Composable
private fun ModeSwitch(mode: AuthMode, enabled: Boolean, onSelect: (AuthMode) -> Unit) {
    val (prompt, link, target) = when (mode) {
        AuthMode.SignIn -> Triple(R.string.auth_new_here, R.string.auth_create_link, AuthMode.SignUp)
        AuthMode.SignUp -> Triple(R.string.auth_have_account, R.string.sign_in, AuthMode.SignIn)
        AuthMode.Recover -> Triple(null, R.string.auth_back, AuthMode.SignIn)
    }
    Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.Center, verticalAlignment = Alignment.CenterVertically) {
        if (prompt != null) Text(stringResource(prompt), color = MaterialTheme.colorScheme.onSurfaceVariant, style = MaterialTheme.typography.bodyMedium)
        TextButton({ onSelect(target) }, Modifier.heightIn(min = 48.dp), enabled = enabled) {
            Text(stringResource(link), fontWeight = FontWeight.SemiBold)
        }
    }
}

@Composable
private fun OrDivider() {
    Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(12.dp)) {
        HorizontalDivider(Modifier.weight(1f))
        Text(stringResource(R.string.auth_or), color = MaterialTheme.colorScheme.onSurfaceVariant, style = MaterialTheme.typography.labelMedium)
        HorizontalDivider(Modifier.weight(1f))
    }
}

@Composable
private fun OAuthButton(label: Int, icon: Int, busy: Boolean, colorful: Boolean = false, onClick: () -> Unit) {
    OutlinedButton(
        onClick, Modifier.fillMaxWidth().heightIn(min = 52.dp), enabled = !busy,
        shape = RoundedCornerShape(16.dp),
    ) {
        Icon(painterResource(icon), null, Modifier.size(20.dp),
            tint = if (colorful) Color.Unspecified else LocalContentColor.current)
        Spacer(Modifier.width(10.dp))
        Text(stringResource(label), fontWeight = FontWeight.Medium, maxLines = 1)
    }
}

@Composable
private fun AuthField(
    value: String,
    change: (String) -> Unit,
    label: Int,
    leading: ImageVector,
    type: KeyboardType,
    invalid: Boolean,
    message: Int,
    enabled: Boolean,
    ime: ImeAction = ImeAction.Next,
    onDone: (() -> Unit)? = null,
) {
    OutlinedTextField(
        value = value,
        onValueChange = change,
        modifier = Modifier.fillMaxWidth(),
        enabled = enabled,
        singleLine = true,
        label = { Text(stringResource(label)) }, isError = invalid,
        supportingText = if (invalid) ({ Text(stringResource(message)) }) else null,
        leadingIcon = { Icon(leading, null) },
        colors = fieldColors(),
        keyboardOptions = KeyboardOptions(keyboardType = type, imeAction = ime),
        keyboardActions = androidx.compose.foundation.text.KeyboardActions(onDone = { onDone?.invoke() }),
        shape = RoundedCornerShape(16.dp),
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
    AuthError.Provider -> R.string.auth_provider_error
    else -> R.string.err_unknown
}

@Composable
private fun LanguageSelector(
    language: String,
    enabled: Boolean,
    modifier: Modifier = Modifier,
    onSelect: (String) -> Unit,
) {
    val colors = MaterialTheme.colorScheme
    Row(modifier, horizontalArrangement = Arrangement.End) {
        Row(
            Modifier.clip(RoundedCornerShape(13.dp))
                .background(colors.surface.copy(alpha = 0.88f))
                .border(1.dp, colors.outlineVariant.copy(alpha = 0.8f), RoundedCornerShape(13.dp))
                .padding(3.dp)
                .selectableGroup(),
        ) {
            listOf("en", "es", "pt").forEach { tag ->
                val selected = language == tag
                Box(
                    Modifier.width(36.dp).height(28.dp).clip(RoundedCornerShape(10.dp))
                        .background(if (selected) colors.primaryContainer else Color.Transparent)
                        .selectable(selected, enabled = enabled, role = Role.RadioButton) { onSelect(tag) },
                    contentAlignment = Alignment.Center,
                ) {
                    Text(
                        tag.uppercase(java.util.Locale.ROOT),
                        color = if (selected) colors.onPrimaryContainer else colors.onSurfaceVariant,
                        fontWeight = if (selected) FontWeight.SemiBold else FontWeight.Medium,
                        fontSize = 10.sp,
                    )
                }
            }
        }
    }
}

@Composable
private fun AuthTopBar(language: String, enabled: Boolean, onLanguage: (String) -> Unit) {
    Row(
        Modifier.fillMaxWidth().padding(horizontal = 20.dp, vertical = 12.dp),
        verticalAlignment = Alignment.CenterVertically,
        horizontalArrangement = Arrangement.spacedBy(10.dp),
    ) {
        Box(
            Modifier.size(32.dp).clip(RoundedCornerShape(10.dp)).background(MaterialTheme.colorScheme.primaryContainer),
            contentAlignment = Alignment.Center,
        ) {
            Icon(Icons.Outlined.School, null, tint = MaterialTheme.colorScheme.onPrimaryContainer, modifier = Modifier.size(20.dp))
        }
        Text(stringResource(R.string.app_name), fontWeight = FontWeight.Bold, style = MaterialTheme.typography.titleMedium)
        Spacer(Modifier.weight(1f))
        LanguageSelector(language, enabled, onSelect = onLanguage)
    }
}

/** Bit is the brand: large and alive at rest, smaller when the keyboard needs the room. */
@Composable
private fun AuthHero(mood: BitMood, mode: AuthMode, compact: Boolean) {
    val bitSize by animateDpAsState(if (compact) 72.dp else 136.dp, label = "bitSize")
    var greeted by rememberSaveable { mutableStateOf(false) }
    LaunchedEffect(Unit) { kotlinx.coroutines.delay(1800); greeted = true }
    Column(
        Modifier.fillMaxWidth().padding(horizontal = 24.dp, vertical = if (compact) 4.dp else 20.dp),
        horizontalAlignment = Alignment.CenterHorizontally,
        verticalArrangement = Arrangement.spacedBy(8.dp),
    ) {
        Box(contentAlignment = Alignment.Center) {
            Box(
                Modifier.size(bitSize * 1.25f).clip(CircleShape).background(
                    Brush.radialGradient(listOf(MaterialTheme.colorScheme.primary.copy(alpha = 0.28f), Color.Transparent)),
                ),
            )
            Bit(mood, Modifier.size(bitSize), waving = !greeted && mood == BitMood.Idle)
        }
        Text(
            stringResource(when (mode) {
                AuthMode.SignIn -> R.string.login_title
                AuthMode.SignUp -> R.string.auth_join_title
                AuthMode.Recover -> R.string.auth_forgot
            }),
            style = MaterialTheme.typography.headlineMedium,
            fontWeight = FontWeight.Bold,
            textAlign = TextAlign.Center,
        )
        if (!compact) {
            Text(
                stringResource(if (mode == AuthMode.SignUp) R.string.auth_join_head else R.string.auth_head),
                color = MaterialTheme.colorScheme.onSurfaceVariant,
                style = MaterialTheme.typography.bodyLarge,
                textAlign = TextAlign.Center,
            )
        }
    }
}
