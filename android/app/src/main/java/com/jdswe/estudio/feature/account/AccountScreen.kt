package com.jdswe.estudio.feature.account

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.selection.selectable
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.outlined.Logout
import androidx.compose.material.icons.outlined.Brush
import androidx.compose.material.icons.outlined.Check
import androidx.compose.material.icons.outlined.ColorLens
import androidx.compose.material.icons.outlined.DeleteForever
import androidx.compose.material.icons.outlined.Email
import androidx.compose.material.icons.outlined.Lock
import androidx.compose.material.icons.outlined.Sync
import androidx.compose.material.icons.outlined.Translate
import androidx.compose.material.icons.outlined.Wallpaper
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.SegmentedButton
import androidx.compose.material3.SegmentedButtonDefaults
import androidx.compose.material3.SingleChoiceSegmentedButtonRow
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.luminance
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.LinkAnnotation
import androidx.compose.ui.text.SpanStyle
import androidx.compose.ui.text.TextLinkStyles
import androidx.compose.ui.text.buildAnnotatedString
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.text.withLink
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.jdswe.estudio.BuildConfig
import com.jdswe.estudio.R
import com.jdswe.estudio.domain.SyncState
import com.jdswe.estudio.ui.AppBackdrop
import com.jdswe.estudio.ui.Avatar
import com.jdswe.estudio.ui.ConfirmDialog
import com.jdswe.estudio.ui.LocalAppServices
import com.jdswe.estudio.ui.currentLocale
import com.jdswe.estudio.ui.shrinkPhoto
import com.jdswe.estudio.ui.theme.Palette
import com.jdswe.estudio.ui.theme.ThemeChoice
import kotlinx.coroutines.launch

private data class ProfileBackdrop(val id: String, val label: Int, val colors: List<Color>)

private val profileBackdrops = listOf(
    ProfileBackdrop("aurora", R.string.account_bg_aurora, listOf(Color(0xFF29205F), Color(0xFF246E79), Color(0xFF9B4F91))),
    ProfileBackdrop("ocean", R.string.account_bg_ocean, listOf(Color(0xFF0B3557), Color(0xFF167CA0), Color(0xFF42B7A5))),
    ProfileBackdrop("sunset", R.string.account_bg_sunset, listOf(Color(0xFF6B285F), Color(0xFFD05E62), Color(0xFFE9A74E))),
    ProfileBackdrop("forest", R.string.account_bg_forest, listOf(Color(0xFF12352F), Color(0xFF26755A), Color(0xFF91B868))),
    ProfileBackdrop("violet", R.string.account_bg_violet, listOf(Color(0xFF49338F), Color(0xFF816BE0), Color(0xFFC56CAD))),
    ProfileBackdrop("midnight", R.string.account_bg_midnight, listOf(Color(0xFF171B2A), Color(0xFF343E5D), Color(0xFF68738C))),
)

@Composable
fun AccountScreen(vm: AccountViewModel, theme: ThemeChoice = ThemeChoice.System, onTheme: (ThemeChoice) -> Unit = {}) {
    val session by vm.session.collectAsState()
    val settings by vm.settings.collectAsState()
    val sync by vm.syncState.collectAsState()
    val signOutBlocked by vm.signOutBlocked.collectAsState()
    val deleting by vm.deleting.collectAsState()
    var deleteOpen by remember { mutableStateOf(false) }
    var confirm by remember { mutableStateOf(false) }
    val name = settings.name.ifBlank { session?.name.orEmpty() }
    val email = session?.email.orEmpty()
    val profileBackground = profileBackdrops.firstOrNull { it.id == settings.profileBackground } ?: profileBackdrops.first()

    Column(
        Modifier.fillMaxSize().verticalScroll(rememberScrollState()).padding(horizontal = 18.dp, vertical = 16.dp),
        verticalArrangement = Arrangement.spacedBy(18.dp),
    ) {
        Column(verticalArrangement = Arrangement.spacedBy(4.dp)) {
            Text(stringResource(R.string.nav_account), fontSize = 30.sp, fontWeight = FontWeight.Bold)
            Text(stringResource(R.string.account_subtitle), fontSize = 14.sp, color = MaterialTheme.colorScheme.onSurfaceVariant)
        }

        ProfileHeader(name, if (settings.username.isNotBlank()) "@" + settings.username else email, profileBackground)

        ProfileCard(vm, settings.username, settings.avatar.isNotBlank())

        Column(
            Modifier.fillMaxWidth().clip(RoundedCornerShape(22.dp)).background(MaterialTheme.colorScheme.surface)
                .border(1.dp, MaterialTheme.colorScheme.outlineVariant, RoundedCornerShape(22.dp)).padding(16.dp),
            verticalArrangement = Arrangement.spacedBy(12.dp),
        ) {
            Row(verticalAlignment = Alignment.CenterVertically) {
                Column(Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(3.dp)) {
                    Text(stringResource(R.string.account_profile_background), fontSize = 16.sp, fontWeight = FontWeight.SemiBold)
                    Text(stringResource(R.string.account_profile_background_hint), fontSize = 12.sp, color = MaterialTheme.colorScheme.onSurfaceVariant)
                }
                TextButton(onClick = { vm.setProfileBackground(profileBackdrops.first().id) }, enabled = profileBackground.id != profileBackdrops.first().id) {
                    Text(stringResource(R.string.account_bg_reset))
                }
            }
            ProfileBackdropRow(profileBackdrops.take(3), profileBackground.id, vm::setProfileBackground)
            ProfileBackdropRow(profileBackdrops.drop(3), profileBackground.id, vm::setProfileBackground)
        }

        Column(
            Modifier.fillMaxWidth().clip(RoundedCornerShape(22.dp)).background(MaterialTheme.colorScheme.surface)
                .border(1.dp, MaterialTheme.colorScheme.outlineVariant, RoundedCornerShape(22.dp)).padding(16.dp),
            verticalArrangement = Arrangement.spacedBy(14.dp),
        ) {
            Text(stringResource(R.string.account_preferences), fontSize = 17.sp, fontWeight = FontWeight.SemiBold)
            val services = LocalAppServices.current
            val language = currentLocale().language
            val segColors = SegmentedButtonDefaults.colors(
                activeContainerColor = MaterialTheme.colorScheme.primary,
                activeContentColor = MaterialTheme.colorScheme.onPrimary,
                inactiveContainerColor = MaterialTheme.colorScheme.surfaceVariant,
                inactiveContentColor = MaterialTheme.colorScheme.onSurfaceVariant,
            )
            PreferenceBlock(Icons.Outlined.Translate, R.string.language) {
                SingleChoiceSegmentedButtonRow(Modifier.fillMaxWidth()) {
                    listOf("en", "es", "pt").forEachIndexed { index, tag ->
                        SegmentedButton(
                            selected = language == tag, onClick = { services.changeLanguage(tag) },
                            shape = SegmentedButtonDefaults.itemShape(index, 3),
                            modifier = Modifier.weight(1f),
                            colors = segColors,
                        ) { Text(tag.uppercase(java.util.Locale.ROOT)) }
                    }
                }
            }
            HorizontalDivider(color = MaterialTheme.colorScheme.outlineVariant)
            RemindersSwitch()
            HorizontalDivider(color = MaterialTheme.colorScheme.outlineVariant)
            PreferenceBlock(Icons.Outlined.ColorLens, R.string.theme_set) {
                SingleChoiceSegmentedButtonRow(Modifier.fillMaxWidth()) {
                    ThemeChoice.entries.forEachIndexed { index, choice ->
                        SegmentedButton(
                            selected = theme == choice, onClick = { onTheme(choice) },
                            shape = SegmentedButtonDefaults.itemShape(index, ThemeChoice.entries.size),
                            modifier = Modifier.weight(1f),
                            colors = segColors,
                        ) { Text(stringResource(when (choice) { ThemeChoice.System -> R.string.theme_system; ThemeChoice.Light -> R.string.theme_light; ThemeChoice.Dark -> R.string.theme_dark })) }
                    }
                }
            }
            HorizontalDivider(color = MaterialTheme.colorScheme.outlineVariant)
            AccentPicker()
            HorizontalDivider(color = MaterialTheme.colorScheme.outlineVariant)
            BackdropPicker()
        }

        val (syncLabel, syncColor) = when (sync) {
            SyncState.Ok -> R.string.sync_ok to Palette.Ok
            SyncState.Running -> R.string.sync_running to MaterialTheme.colorScheme.primary
            SyncState.Offline -> R.string.sync_offline to Palette.Warn
            SyncState.Error -> R.string.sync_error to Palette.Bad
            SyncState.Idle -> R.string.sync_idle to MaterialTheme.colorScheme.onSurfaceVariant
        }
        Row(
            Modifier.fillMaxWidth().clip(RoundedCornerShape(20.dp)).background(MaterialTheme.colorScheme.surface)
                .border(1.dp, MaterialTheme.colorScheme.outlineVariant, RoundedCornerShape(20.dp)).padding(16.dp),
            verticalAlignment = Alignment.CenterVertically,
        ) {
            Box(Modifier.size(36.dp).clip(CircleShape).background(syncColor.copy(alpha = 0.14f)), contentAlignment = Alignment.Center) {
                Box(Modifier.size(10.dp).background(syncColor, CircleShape))
            }
            Spacer(Modifier.width(12.dp))
            Text(stringResource(syncLabel), Modifier.weight(1f), fontSize = 14.sp, fontWeight = FontWeight.Medium)
            OutlinedButton({ vm.sync() }, enabled = sync != SyncState.Running) {
                Icon(Icons.Outlined.Sync, null, Modifier.size(18.dp))
                Spacer(Modifier.width(6.dp))
                Text(stringResource(R.string.sync_now))
            }
        }
        session?.let { SignInMethods(it.space) }
        if (signOutBlocked && sync != SyncState.Ok) {
            Text(stringResource(R.string.sign_out_pending), color = MaterialTheme.colorScheme.error)
        }
        OutlinedButton(
            { confirm = true },
            Modifier.fillMaxWidth().height(50.dp),
            colors = androidx.compose.material3.ButtonDefaults.outlinedButtonColors(contentColor = MaterialTheme.colorScheme.error),
        ) {
            Icon(Icons.AutoMirrored.Outlined.Logout, null, Modifier.size(18.dp))
            Spacer(Modifier.width(8.dp))
            Text(stringResource(R.string.sign_out))
        }
        DangerZone(deleting) { deleteOpen = true }
        LegalLinks()
        Text("Estudio ${BuildConfig.VERSION_NAME}", Modifier.fillMaxWidth(), fontSize = 12.sp, color = MaterialTheme.colorScheme.onSurfaceVariant)
    }

    if (deleteOpen) DeleteAccountDialog(session?.space ?: "email", deleting, onConfirm = vm::deleteAccount, onDismiss = { deleteOpen = false })
    if (confirm) ConfirmDialog(stringResource(R.string.sign_out_q), stringResource(R.string.sign_out), { confirm = false; vm.signOut() }, { confirm = false }, danger = false)
}

@Composable
private fun ProfileHeader(name: String, email: String, backdrop: ProfileBackdrop) {
    Box(
        Modifier.fillMaxWidth().height(194.dp).clip(RoundedCornerShape(26.dp))
            .background(Brush.linearGradient(backdrop.colors)),
    ) {
        Box(
            Modifier.fillMaxSize().background(
                Brush.verticalGradient(listOf(Color.Transparent, Color.Black.copy(alpha = 0.72f))),
            ),
        )
        Row(
            Modifier.align(Alignment.BottomStart).fillMaxWidth().padding(20.dp),
            verticalAlignment = Alignment.CenterVertically,
        ) {
            Avatar(
                name.ifBlank { email.removePrefix("@") }.ifBlank { "E" }, 58.dp,
                Modifier.border(2.dp, Color.White.copy(alpha = 0.8f), CircleShape),
                background = Color.White.copy(alpha = 0.18f), content = Color.White,
            )
            Spacer(Modifier.width(14.dp))
            Column(Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(3.dp)) {
                Text(
                    name.ifBlank { stringResource(R.string.account_profile_fallback) },
                    color = Color.White,
                    fontSize = 19.sp,
                    fontWeight = FontWeight.Bold,
                    maxLines = 1,
                    overflow = TextOverflow.Ellipsis,
                )
                if (email.isNotBlank()) {
                    Text(email, color = Color.White.copy(alpha = 0.86f), fontSize = 13.sp, maxLines = 1, overflow = TextOverflow.Ellipsis)
                }
            }
        }
    }
}

/** The web's accent colors (#85); the whole app recolors as soon as one is picked. */
@Composable
private fun AccentPicker() {
    val look = com.jdswe.estudio.ui.theme.LocalAppearance.current
    val dark = MaterialTheme.colorScheme.background.luminance() < 0.5f
    PreferenceBlock(Icons.Outlined.Brush, R.string.accent) {
        Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
            com.jdswe.estudio.ui.theme.Accent.entries.forEach { a ->
                val color = if (dark) a.dark else a.light
                val selected = a == look.accent
                val name = stringResource(accentNames.getValue(a))
                Box(
                    Modifier.size(40.dp).clip(CircleShape)
                        .border(if (selected) 3.dp else 0.dp, MaterialTheme.colorScheme.onSurface, CircleShape)
                        .padding(if (selected) 5.dp else 0.dp).clip(CircleShape).background(color)
                        .selectable(selected = selected, role = androidx.compose.ui.semantics.Role.RadioButton) { look.setAccent(a) }
                        .semantics { contentDescription = name }
                        .testTag("accent-${a.key}"),
                    contentAlignment = Alignment.Center,
                ) {
                    if (selected) Icon(Icons.Outlined.Check, null, Modifier.size(16.dp), tint = com.jdswe.estudio.ui.theme.readableOn(color))
                }
            }
        }
    }
}

/** Plain, blueprint grid or dots, previewed with the current accent (#85). */
@Composable
private fun BackdropPicker() {
    val look = com.jdswe.estudio.ui.theme.LocalAppearance.current
    PreferenceBlock(Icons.Outlined.Wallpaper, R.string.background) {
        Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(10.dp)) {
            com.jdswe.estudio.ui.theme.Backdrop.entries.forEach { b ->
                val selected = b == look.backdrop
                val shape = RoundedCornerShape(14.dp)
                Column(
                    Modifier.weight(1f).clip(shape)
                        .border(if (selected) 2.dp else 1.dp, if (selected) MaterialTheme.colorScheme.primary else MaterialTheme.colorScheme.outlineVariant, shape)
                        .selectable(selected = selected, role = androidx.compose.ui.semantics.Role.RadioButton) { look.setBackdrop(b) }
                        .testTag("bg-${b.key}"),
                    horizontalAlignment = Alignment.CenterHorizontally,
                ) {
                    Box(Modifier.fillMaxWidth().height(54.dp).background(MaterialTheme.colorScheme.background)) {
                        AppBackdrop(Modifier.matchParentSize(), b)
                    }
                    Text(stringResource(backdropNames.getValue(b)), Modifier.padding(vertical = 7.dp), fontSize = 12.sp,
                        fontWeight = if (selected) FontWeight.SemiBold else FontWeight.Normal)
                }
            }
        }
    }
}

private val accentNames = mapOf(
    com.jdswe.estudio.ui.theme.Accent.Violet to R.string.accent_violet, com.jdswe.estudio.ui.theme.Accent.Blue to R.string.accent_blue,
    com.jdswe.estudio.ui.theme.Accent.Teal to R.string.accent_teal, com.jdswe.estudio.ui.theme.Accent.Green to R.string.accent_green,
    com.jdswe.estudio.ui.theme.Accent.Orange to R.string.accent_orange, com.jdswe.estudio.ui.theme.Accent.Pink to R.string.accent_pink,
)
private val backdropNames = mapOf(
    com.jdswe.estudio.ui.theme.Backdrop.Plain to R.string.bg_plain, com.jdswe.estudio.ui.theme.Backdrop.Grid to R.string.bg_grid,
    com.jdswe.estudio.ui.theme.Backdrop.Dots to R.string.bg_dots,
)

/** Reminders when Estudio is closed (#41); asks for the notification permission when needed. */
@Composable
private fun RemindersSwitch() {
    val scheduler = LocalAppServices.current.reminders
    val on by scheduler.enabled.collectAsState()
    val ask = androidx.activity.compose.rememberLauncherForActivityResult(androidx.activity.result.contract.ActivityResultContracts.RequestPermission()) { granted ->
        if (granted) scheduler.setEnabled(true)
    }
    Row(verticalAlignment = Alignment.CenterVertically) {
        Column(Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(3.dp)) {
            Text(stringResource(R.string.reminder_setting), fontSize = 15.sp, fontWeight = FontWeight.SemiBold)
            Text(stringResource(R.string.reminder_setting_hint), fontSize = 12.sp, color = MaterialTheme.colorScheme.onSurfaceVariant)
        }
        androidx.compose.material3.Switch(
            checked = on,
            modifier = Modifier.testTag("reminders"),
            onCheckedChange = { want ->
                when {
                    !want -> scheduler.setEnabled(false)
                    scheduler.canNotify() -> scheduler.setEnabled(true)
                    // canNotify() is always true below Android 13, which has no such permission.
                    android.os.Build.VERSION.SDK_INT >= android.os.Build.VERSION_CODES.TIRAMISU -> ask.launch(android.Manifest.permission.POST_NOTIFICATIONS)
                }
            },
        )
    }
}

/** Photo and unique username of this account (#17). */
@Composable
private fun ProfileCard(vm: AccountViewModel, username: String, hasPhoto: Boolean) {
    val context = androidx.compose.ui.platform.LocalContext.current
    val scope = androidx.compose.runtime.rememberCoroutineScope()
    val busy by vm.profileBusy.collectAsState()
    val result by vm.usernameResult.collectAsState()
    var photoError by remember { mutableStateOf(false) }
    var draft by remember(username) { mutableStateOf(username) }
    val picker = androidx.activity.compose.rememberLauncherForActivityResult(androidx.activity.result.contract.ActivityResultContracts.PickVisualMedia()) { uri ->
        if (uri != null) scope.launch {
            val bytes = shrinkPhoto(context, uri)
            photoError = bytes == null || !vm.savePhoto(bytes)
        }
    }
    Column(
        Modifier.fillMaxWidth().clip(RoundedCornerShape(22.dp)).background(MaterialTheme.colorScheme.surface)
            .border(1.dp, MaterialTheme.colorScheme.outlineVariant, RoundedCornerShape(22.dp)).padding(16.dp),
        verticalArrangement = Arrangement.spacedBy(12.dp),
    ) {
        Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(12.dp)) {
            Avatar(draft.ifBlank { "?" }, 52.dp)
            Column(Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(3.dp)) {
                Text(stringResource(R.string.profile_photo), fontSize = 16.sp, fontWeight = FontWeight.SemiBold)
                Text(
                    stringResource(if (photoError) R.string.profile_photo_error else R.string.profile_photo_hint), fontSize = 12.sp,
                    color = if (photoError) MaterialTheme.colorScheme.error else MaterialTheme.colorScheme.onSurfaceVariant,
                )
            }
        }
        Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
            androidx.compose.material3.FilledTonalButton(
                onClick = { photoError = false; picker.launch(androidx.activity.result.PickVisualMediaRequest(androidx.activity.result.contract.ActivityResultContracts.PickVisualMedia.ImageOnly)) },
                enabled = !busy,
            ) { Text(stringResource(R.string.profile_photo_change)) }
            if (hasPhoto) TextButton(onClick = { scope.launch { photoError = !vm.removePhoto() } }, enabled = !busy) { Text(stringResource(R.string.profile_photo_remove)) }
        }
        HorizontalDivider(color = MaterialTheme.colorScheme.outlineVariant)
        Text(stringResource(R.string.profile_username), fontSize = 16.sp, fontWeight = FontWeight.SemiBold)
        Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(8.dp)) {
            androidx.compose.material3.OutlinedTextField(
                value = draft,
                onValueChange = { draft = it.lowercase().filter { c -> c.isLetterOrDigit() || c == '_' }.take(20); vm.clearUsernameResult() },
                prefix = { Text("@") },
                singleLine = true,
                modifier = Modifier.weight(1f).testTag("username"),
                keyboardOptions = androidx.compose.foundation.text.KeyboardOptions(
                    capitalization = androidx.compose.ui.text.input.KeyboardCapitalization.None,
                    autoCorrectEnabled = false,
                    imeAction = androidx.compose.ui.text.input.ImeAction.Done,
                ),
            )
            androidx.compose.material3.Button(onClick = { vm.saveUsername(draft) }, enabled = !busy && draft != username) { Text(stringResource(R.string.profile_save)) }
        }
        val (msg, bad) = when (result) {
            com.jdswe.estudio.domain.UsernameResult.Saved -> R.string.profile_username_saved to false
            com.jdswe.estudio.domain.UsernameResult.Invalid -> R.string.profile_username_invalid to true
            com.jdswe.estudio.domain.UsernameResult.Taken -> R.string.profile_username_taken to true
            com.jdswe.estudio.domain.UsernameResult.Reserved -> R.string.profile_username_reserved to true
            com.jdswe.estudio.domain.UsernameResult.Error -> R.string.profile_username_error to true
            null -> R.string.profile_username_hint to false
        }
        Text(stringResource(msg), fontSize = 12.sp, color = if (bad) MaterialTheme.colorScheme.error else MaterialTheme.colorScheme.onSurfaceVariant)
    }
}

@Composable
private fun ProfileBackdropRow(options: List<ProfileBackdrop>, selected: String, onSelect: (String) -> Unit) {
    Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
        options.forEach { option ->
            val shape = RoundedCornerShape(14.dp)
            Column(
                Modifier.weight(1f).clip(shape).selectable(
                    selected = selected == option.id,
                    onClick = { onSelect(option.id) },
                    role = Role.RadioButton,
                ).padding(3.dp),
                horizontalAlignment = Alignment.CenterHorizontally,
                verticalArrangement = Arrangement.spacedBy(5.dp),
            ) {
                Box(
                    Modifier.fillMaxWidth().height(48.dp).clip(shape)
                        .background(Brush.linearGradient(option.colors))
                        .border(
                            if (selected == option.id) 2.dp else 1.dp,
                            if (selected == option.id) MaterialTheme.colorScheme.primary else MaterialTheme.colorScheme.outlineVariant,
                            shape,
                        ),
                    contentAlignment = Alignment.Center,
                ) {
                    if (selected == option.id) Icon(Icons.Outlined.Check, null, tint = Color.White, modifier = Modifier.size(20.dp))
                }
                Text(stringResource(option.label), fontSize = 11.sp, maxLines = 1, overflow = TextOverflow.Ellipsis)
            }
        }
    }
}

/** One preference: its label with an icon, and the control below at full width. */
@Composable
private fun PreferenceBlock(icon: ImageVector, label: Int, control: @Composable () -> Unit) {
    Column(verticalArrangement = Arrangement.spacedBy(10.dp)) {
        Row(verticalAlignment = Alignment.CenterVertically) {
            Box(
                Modifier.size(30.dp).clip(RoundedCornerShape(10.dp))
                    .background(MaterialTheme.colorScheme.primary.copy(alpha = 0.14f)),
                contentAlignment = Alignment.Center,
            ) { Icon(icon, null, Modifier.size(17.dp), tint = MaterialTheme.colorScheme.primary) }
            Spacer(Modifier.width(10.dp))
            Text(stringResource(label), fontSize = 15.sp, fontWeight = FontWeight.Medium)
        }
        control()
    }
}

/** Which account this is (#187): email, Google and GitHub are separate accounts. */
@Composable
private fun SignInMethods(started: String) {
    val current = started.takeIf { it in setOf("email", "google", "github") } ?: "email"
    Column(
        Modifier.fillMaxWidth().clip(RoundedCornerShape(20.dp)).background(MaterialTheme.colorScheme.surface)
            .border(1.dp, MaterialTheme.colorScheme.outlineVariant, RoundedCornerShape(20.dp)).padding(16.dp),
        verticalArrangement = Arrangement.spacedBy(10.dp),
    ) {
        Row(verticalAlignment = Alignment.CenterVertically) {
            Text(stringResource(R.string.method_current), Modifier.weight(1f), fontSize = 13.sp, color = MaterialTheme.colorScheme.onSurfaceVariant)
            MethodChip(current, selected = true)
        }
        Row(verticalAlignment = Alignment.Top) {
            Icon(Icons.Outlined.Lock, null, Modifier.size(16.dp).padding(top = 2.dp), tint = MaterialTheme.colorScheme.onSurfaceVariant)
            Spacer(Modifier.width(8.dp))
            Text(stringResource(R.string.method_note), fontSize = 12.sp, lineHeight = 17.sp, color = MaterialTheme.colorScheme.onSurfaceVariant)
        }
    }
}

@Composable
private fun MethodChip(method: String, selected: Boolean) {
    val colors = MaterialTheme.colorScheme
    Row(
        Modifier.clip(CircleShape).background(colors.surfaceVariant.copy(alpha = 0.5f))
            .border(1.dp, if (selected) colors.primary else colors.outlineVariant, CircleShape)
            .padding(horizontal = 12.dp, vertical = 6.dp)
            .semantics(mergeDescendants = true) {},
        verticalAlignment = Alignment.CenterVertically,
    ) {
        when (method) {
            "google" -> Icon(painterResource(R.drawable.ic_google), null, Modifier.size(16.dp), tint = Color.Unspecified)
            "github" -> Icon(painterResource(R.drawable.ic_github), null, Modifier.size(16.dp))
            else -> Icon(Icons.Outlined.Email, null, Modifier.size(16.dp))
        }
        Spacer(Modifier.width(6.dp))
        Text(
            stringResource(methodLabel(method)),
            fontSize = 13.sp, fontWeight = FontWeight.SemiBold,
        )
    }
}

/** Delete account (#26): quiet until opened, then a typed word guards the irreversible step. */
@Composable
private fun DangerZone(state: DeleteState, onOpen: () -> Unit) {
    val error = MaterialTheme.colorScheme.error
    Row(
        Modifier.fillMaxWidth().clip(RoundedCornerShape(20.dp)).background(error.copy(alpha = 0.06f))
            .border(1.dp, error.copy(alpha = 0.35f), RoundedCornerShape(20.dp)).padding(16.dp),
        verticalAlignment = Alignment.CenterVertically,
    ) {
        Column(Modifier.weight(1f)) {
            Text(stringResource(R.string.del_acct), fontWeight = FontWeight.SemiBold, fontSize = 15.sp)
            Text(stringResource(R.string.del_acct_d), fontSize = 12.sp, lineHeight = 16.sp, color = MaterialTheme.colorScheme.onSurfaceVariant)
        }
        Spacer(Modifier.width(12.dp))
        OutlinedButton(onOpen, enabled = state != DeleteState.Running,
            colors = androidx.compose.material3.ButtonDefaults.outlinedButtonColors(contentColor = error)) {
            Icon(Icons.Outlined.DeleteForever, null, Modifier.size(18.dp))
        }
    }
}

@Composable
private fun DeleteAccountDialog(space: String, state: DeleteState, onConfirm: () -> Unit, onDismiss: () -> Unit) {
    val word = stringResource(R.string.del_acct_word)
    var typed by remember { mutableStateOf("") }
    val matches = typed.trim().equals(word, ignoreCase = true)
    val busy = state == DeleteState.Running
    androidx.compose.material3.AlertDialog(
        onDismissRequest = { if (!busy) onDismiss() },
        containerColor = MaterialTheme.colorScheme.surface,
        icon = { Icon(Icons.Outlined.DeleteForever, null, tint = MaterialTheme.colorScheme.error) },
        title = { Text(stringResource(R.string.del_acct_q)) },
        text = {
            Column(verticalArrangement = Arrangement.spacedBy(12.dp)) {
                Text(stringResource(R.string.del_acct_b, stringResource(methodLabel(space))), fontSize = 14.sp, lineHeight = 20.sp)
                androidx.compose.material3.OutlinedTextField(
                    typed, { typed = it }, Modifier.fillMaxWidth(),
                    label = { Text(stringResource(R.string.del_acct_type, word)) },
                    singleLine = true, enabled = !busy,
                    keyboardOptions = androidx.compose.foundation.text.KeyboardOptions(
                        capitalization = androidx.compose.ui.text.input.KeyboardCapitalization.Characters, autoCorrectEnabled = false),
                )
                if (state == DeleteState.Failed) Text(stringResource(R.string.del_acct_err), color = MaterialTheme.colorScheme.error, fontSize = 13.sp)
            }
        },
        confirmButton = {
            androidx.compose.material3.Button(
                onConfirm, enabled = matches && !busy,
                colors = androidx.compose.material3.ButtonDefaults.buttonColors(containerColor = MaterialTheme.colorScheme.error, contentColor = Color.White),
            ) { Text(stringResource(if (busy) R.string.del_acct_busy else R.string.del_acct)) }
        },
        dismissButton = { androidx.compose.material3.TextButton(onDismiss, enabled = !busy) { Text(stringResource(R.string.cancel)) } },
    )
}

private fun methodLabel(method: String) = when (method) {
    "google" -> R.string.auth_google
    "github" -> R.string.auth_github
    else -> R.string.method_email
}

/** The public privacy policy and terms (#224), in the app's language; Google Play wants them reachable in the app. */
@Composable
private fun LegalLinks() {
    val lang = currentLocale().language
    val base = "https://jdswe.github.io/estudio/"
    val link = TextLinkStyles(SpanStyle(color = MaterialTheme.colorScheme.primary))
    val text = buildAnnotatedString {
        withLink(LinkAnnotation.Url("${base}privacy.html?lang=$lang", link)) { append(stringResource(R.string.legal_privacy_full)) }
        append("  ·  ")
        withLink(LinkAnnotation.Url("${base}terms.html?lang=$lang", link)) { append(stringResource(R.string.legal_terms_full)) }
    }
    Text(text, Modifier.fillMaxWidth(), fontSize = 12.sp, color = MaterialTheme.colorScheme.onSurfaceVariant)
}
