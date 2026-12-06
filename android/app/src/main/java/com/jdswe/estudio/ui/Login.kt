package com.jdswe.estudio.ui

import androidx.activity.compose.LocalActivity
import android.content.Intent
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
            Column(
                Modifier.widthIn(max = 480.dp).fillMaxWidth().heightIn(min = viewportHeight)
                    .padding(horizontal = 16.dp, vertical = 10.dp),
                verticalArrangement = Arrangement.spacedBy(10.dp, Alignment.CenterVertically),
            ) {
                AuthHero(mood, lang, enabled = !state.busy) { activity?.changeLanguage(it) }
                Surface(
                    modifier = Modifier.fillMaxWidth(),
                    shape = RoundedCornerShape(26.dp),
                    color = if (dark) Color(0xFF242338) else Color.White,
                    contentColor = colors.onSurface,
                    tonalElevation = 4.dp,
                    border = BorderStroke(1.dp, colors.outlineVariant.copy(alpha = 0.8f)),
                ) {
                    Column(
                        Modifier.padding(16.dp),
                        verticalArrangement = Arrangement.spacedBy(10.dp),
                    ) {
                        if (state.notice != null) {
                            Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                                Icon(Icons.Outlined.CheckCircle, null, tint = colors.primary, modifier = Modifier.size(28.dp))
                                Text(stringResource(R.string.auth_check), style = MaterialTheme.typography.headlineSmall, fontWeight = FontWeight.Bold)
                            }
                            Text(
                                stringResource(if (state.notice == AuthNotice.Recovery) R.string.auth_reset_sent else R.string.auth_confirm_sent),
                                color = colors.onSurfaceVariant,
                            )
                            Button(
                                onClick = { vm.select(AuthMode.SignIn) },
                                modifier = Modifier.fillMaxWidth().height(54.dp),
                                shape = RoundedCornerShape(16.dp),
                            ) {
                                Text(stringResource(R.string.auth_back), fontWeight = FontWeight.SemiBold)
                            }
                        } else {
                            Text(
                                stringResource(when (state.mode) {
                                    AuthMode.SignIn -> R.string.login_title
                                    AuthMode.SignUp -> R.string.auth_create
                                    AuthMode.Recover -> R.string.auth_forgot
                                }),
                                style = MaterialTheme.typography.titleLarge,
                                fontWeight = FontWeight.Bold,
                            )
                            if (state.mode != AuthMode.Recover) {
                                AuthModeSelector(state.mode, enabled = !state.busy, onSelect = vm::select)
                                ProviderOptions()
                            }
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
                                    colors = OutlinedTextFieldDefaults.colors(
                                        unfocusedContainerColor = colors.surfaceVariant,
                                        focusedContainerColor = colors.surfaceVariant,
                                        disabledContainerColor = colors.surfaceVariant.copy(alpha = 0.6f),
                                        errorContainerColor = colors.errorContainer,
                                    ),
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
                                    Modifier.align(Alignment.End),
                                    enabled = !state.busy,
                                ) {
                                    Text(stringResource(R.string.auth_forgot))
                                }
                            }
                            Button(
                                onClick = submit,
                                modifier = Modifier.fillMaxWidth().height(54.dp),
                                enabled = !state.busy,
                                shape = RoundedCornerShape(16.dp),
                            ) {
                                if (state.busy) {
                                    CircularProgressIndicator(Modifier.size(20.dp), strokeWidth = 2.dp)
                                } else {
                                    Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                                        Text(stringResource(action), fontWeight = FontWeight.SemiBold)
                                        Icon(Icons.AutoMirrored.Outlined.ArrowForward, null, modifier = Modifier.size(18.dp))
                                    }
                                }
                            }
                            if (state.mode == AuthMode.Recover) {
                                TextButton(
                                    { vm.select(AuthMode.SignIn) },
                                    enabled = !state.busy,
                                    modifier = Modifier.align(Alignment.CenterHorizontally),
                                ) {
                                    Text(stringResource(R.string.auth_back))
                                }
                            }
                        }
                    }
                    Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        val open: (String) -> Unit = { url -> context.startActivity(Intent(Intent.ACTION_VIEW, url.toUri())) }
                        OAuthButton(R.string.auth_google, R.drawable.ic_google, "google" in state.providers,
                            state.busy, Modifier.weight(1f), colorful = true) { vm.oauth("google", open) }
                        OAuthButton(R.string.auth_github, R.drawable.ic_github, "github" in state.providers,
                            state.busy, Modifier.weight(1f)) { vm.oauth("github", open) }
                    }
                }
            }
        }
    }
}

@Composable
private fun OAuthButton(
    label: Int, icon: Int, enabled: Boolean, busy: Boolean, modifier: Modifier = Modifier,
    colorful: Boolean = false, onClick: () -> Unit,
) {
    OutlinedButton(
        onClick, modifier.heightIn(min = 52.dp), enabled = enabled && !busy,
        shape = RoundedCornerShape(12.dp),
    ) {
        Icon(painterResource(icon), null, Modifier.size(18.dp),
            tint = if (colorful) Color.Unspecified else LocalContentColor.current)
        Spacer(Modifier.width(6.dp))
        Column {
            Text(stringResource(label), fontSize = 13.sp, fontWeight = FontWeight.Medium, maxLines = 1)
            if (!enabled) Text(stringResource(R.string.auth_provider_soon), fontSize = 9.sp,
                color = MaterialTheme.colorScheme.primary, maxLines = 1)
        }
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
        colors = OutlinedTextFieldDefaults.colors(
            unfocusedContainerColor = MaterialTheme.colorScheme.surfaceVariant,
            focusedContainerColor = MaterialTheme.colorScheme.surfaceVariant,
            disabledContainerColor = MaterialTheme.colorScheme.surfaceVariant.copy(alpha = 0.6f),
            errorContainerColor = MaterialTheme.colorScheme.errorContainer,
        ),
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
private fun AuthModeSelector(mode: AuthMode, enabled: Boolean, onSelect: (AuthMode) -> Unit) {
    val colors = MaterialTheme.colorScheme
    Row(
        Modifier.fillMaxWidth().clip(RoundedCornerShape(18.dp))
            .background(colors.surfaceVariant.copy(alpha = 0.82f))
            .padding(4.dp)
            .selectableGroup(),
        horizontalArrangement = Arrangement.spacedBy(4.dp),
    ) {
        listOf(AuthMode.SignIn to R.string.sign_in, AuthMode.SignUp to R.string.auth_create).forEach { (item, label) ->
            val selected = item == mode
            Box(
                Modifier.weight(1f).height(40.dp).clip(RoundedCornerShape(14.dp))
                    .background(if (selected) colors.primary else Color.Transparent)
                    .selectable(selected, enabled = enabled, role = Role.Tab) { onSelect(item) }
                    .padding(horizontal = 8.dp),
                contentAlignment = Alignment.Center,
            ) {
                Text(
                    stringResource(label),
                    color = if (selected) colors.onPrimary else colors.onSurfaceVariant,
                    fontWeight = if (selected) FontWeight.SemiBold else FontWeight.Medium,
                    fontSize = 14.sp,
                    maxLines = 1,
                    overflow = TextOverflow.Ellipsis,
                )
            }
        }
    }
}

@Composable
private fun ProviderOptions() {
    val colors = MaterialTheme.colorScheme
    Column(verticalArrangement = Arrangement.spacedBy(5.dp)) {
        Row(horizontalArrangement = Arrangement.spacedBy(10.dp)) {
            ProviderCard(R.string.auth_google, Modifier.weight(1f), google = true)
            ProviderCard(R.string.auth_github, Modifier.weight(1f), google = false)
        }
        Text(
            stringResource(R.string.auth_provider_note),
            modifier = Modifier.fillMaxWidth(),
            style = MaterialTheme.typography.labelSmall,
            color = colors.onSurfaceVariant,
        )
    }
}

@Composable
private fun ProviderCard(label: Int, modifier: Modifier, google: Boolean) {
    val colors = MaterialTheme.colorScheme
    val shape = RoundedCornerShape(16.dp)
    Column(
        modifier.clip(shape)
            .background(
                Brush.horizontalGradient(
                    listOf(colors.primaryContainer.copy(alpha = 0.62f), colors.surfaceVariant.copy(alpha = 0.72f)),
                ),
            )
            .border(1.dp, colors.outlineVariant.copy(alpha = 0.9f), shape)
            .semantics { disabled() }
            .padding(horizontal = 6.dp, vertical = 6.dp),
        horizontalAlignment = Alignment.CenterHorizontally,
        verticalArrangement = Arrangement.spacedBy(3.dp),
    ) {
        Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(7.dp)) {
            if (google) {
                GoogleMark()
            } else {
                Icon(
                    painterResource(R.drawable.ic_github_mark),
                    contentDescription = null,
                    modifier = Modifier.size(22.dp),
                    tint = colors.onSurface,
                )
            }
            Text(
                stringResource(label),
                style = MaterialTheme.typography.titleSmall,
                fontWeight = FontWeight.SemiBold,
                color = colors.onSurface,
                maxLines = 1,
            )
        }
        Text(
            stringResource(R.string.auth_provider_soon),
            style = MaterialTheme.typography.labelSmall,
            color = colors.onSurfaceVariant,
            maxLines = 1,
        )
    }
}

@Composable
private fun GoogleMark() {
    Canvas(Modifier.size(22.dp)) {
        val inset = 2.dp.toPx()
        val strokeWidth = 3.2.dp.toPx()
        val arcSize = androidx.compose.ui.geometry.Size(size.width - inset * 2, size.height - inset * 2)
        val topLeft = androidx.compose.ui.geometry.Offset(inset, inset)
        val style = Stroke(width = strokeWidth, cap = StrokeCap.Round)
        drawArc(Color(0xFF4285F4), -45f, 90f, false, topLeft, arcSize, style = style)
        drawArc(Color(0xFF34A853), 45f, 90f, false, topLeft, arcSize, style = style)
        drawArc(Color(0xFFFBBC05), 135f, 90f, false, topLeft, arcSize, style = style)
        drawArc(Color(0xFFEA4335), 225f, 90f, false, topLeft, arcSize, style = style)
        drawLine(
            Color(0xFF4285F4),
            androidx.compose.ui.geometry.Offset(size.width * 0.53f, size.height * 0.5f),
            androidx.compose.ui.geometry.Offset(size.width - inset, size.height * 0.5f),
            strokeWidth,
            cap = StrokeCap.Round,
        )
    }
}

@Composable
private fun AuthHero(mood: BitMood, language: String, enabled: Boolean, onLanguage: (String) -> Unit) {
    val colors = MaterialTheme.colorScheme
    val dark = colors.background.luminance() < 0.5f
    val shape = RoundedCornerShape(26.dp)
    val gradient = if (dark) {
        listOf(Color(0xFF382765), Color(0xFF29365D))
    } else {
        listOf(Color(0xFF4B358A), Color(0xFF325A89))
    }
    Box(
        Modifier.fillMaxWidth().clip(shape)
            .background(Brush.linearGradient(gradient))
            .border(1.dp, Color.White.copy(alpha = 0.16f), shape),
    ) {
        Canvas(Modifier.matchParentSize()) {
            val spacing = 24.dp.toPx()
            val grid = Color.White.copy(alpha = 0.055f)
            val stroke = 0.7.dp.toPx()
            var x = 0f
            while (x <= size.width) {
                drawLine(grid, androidx.compose.ui.geometry.Offset(x, 0f), androidx.compose.ui.geometry.Offset(x, size.height), stroke)
                x += spacing
            }
            var y = 0f
            while (y <= size.height) {
                drawLine(grid, androidx.compose.ui.geometry.Offset(0f, y), androidx.compose.ui.geometry.Offset(size.width, y), stroke)
                y += spacing
            }
        }
        Column(
            Modifier.fillMaxWidth().padding(horizontal = 14.dp, vertical = 10.dp),
            verticalArrangement = Arrangement.spacedBy(7.dp),
        ) {
            Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                Box(
                    Modifier.size(30.dp).clip(RoundedCornerShape(10.dp))
                        .background(Color.White.copy(alpha = 0.18f)),
                    contentAlignment = Alignment.Center,
                ) {
                    Icon(Icons.Outlined.School, null, tint = Color.White, modifier = Modifier.size(19.dp))
                }
                Text(stringResource(R.string.app_name), color = Color.White, fontWeight = FontWeight.Bold)
                Spacer(Modifier.weight(1f))
                LanguageSelector(language, enabled, onSelect = onLanguage)
            }
            Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                Text(
                    stringResource(R.string.auth_head),
                    Modifier.weight(1f),
                    color = Color.White,
                    fontSize = 18.sp,
                    lineHeight = 21.sp,
                    fontWeight = FontWeight.Bold,
                    maxLines = 2,
                    overflow = TextOverflow.Ellipsis,
                )
                Box(
                    Modifier.size(54.dp).clip(CircleShape).background(Color.White.copy(alpha = 0.12f)),
                    contentAlignment = Alignment.Center,
                ) {
                    Bit(mood, Modifier.size(50.dp))
                }
            }
            Row(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                FeaturePill(Icons.Outlined.AccessTime, R.string.auth_feature_focus, Modifier.weight(1f))
                FeaturePill(Icons.Outlined.CalendarToday, R.string.auth_feature_calendar, Modifier.weight(1f))
                FeaturePill(Icons.Outlined.CheckCircle, R.string.auth_feature_tasks, Modifier.weight(1f))
            }
        }
    }
}

@Composable
private fun FeaturePill(icon: ImageVector, label: Int, modifier: Modifier = Modifier) {
    Row(
        modifier.clip(RoundedCornerShape(12.dp))
            .background(Color.White.copy(alpha = 0.12f))
            .padding(horizontal = 6.dp, vertical = 4.dp),
        verticalAlignment = Alignment.CenterVertically,
        horizontalArrangement = Arrangement.spacedBy(5.dp),
    ) {
        Icon(icon, null, Modifier.size(12.dp), tint = Color(0xFFE0D7FF))
        Text(
            stringResource(label),
            color = Color.White,
            fontSize = 9.sp,
            fontWeight = FontWeight.Medium,
            maxLines = 1,
            overflow = TextOverflow.Ellipsis,
        )
    }
}
