package com.jdswe.estudio.ui

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.statusBarsPadding
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.outlined.Logout
import androidx.compose.material.icons.outlined.Sync
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.SegmentedButton
import androidx.compose.material3.SegmentedButtonDefaults
import androidx.compose.material3.SingleChoiceSegmentedButtonRow
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.activity.compose.LocalActivity
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.jdswe.estudio.BuildConfig
import com.jdswe.estudio.MainActivity
import com.jdswe.estudio.R
import com.jdswe.estudio.data.SyncState
import com.jdswe.estudio.ui.theme.Palette
import com.jdswe.estudio.ui.theme.ThemeChoice

@Composable
fun AccountScreen(vm: MainViewModel, theme: ThemeChoice = ThemeChoice.System, onTheme: (ThemeChoice) -> Unit = {}) {
    val session by vm.session.collectAsState()
    val settings by vm.settings.collectAsState()
    val sync by vm.syncState.collectAsState()
    val signOutBlocked by vm.signOutBlocked.collectAsState()
    var confirm by remember { mutableStateOf(false) }
    val name = settings.name.ifBlank { session?.name.orEmpty() }
    val email = session?.email.orEmpty()

    Column(Modifier.statusBarsPadding().verticalScroll(rememberScrollState()).padding(16.dp), verticalArrangement = Arrangement.spacedBy(12.dp)) {
        Text(stringResource(R.string.nav_account), fontSize = 28.sp, fontWeight = FontWeight.SemiBold)
        Row(
            Modifier.fillMaxWidth().clip(RoundedCornerShape(16.dp)).background(MaterialTheme.colorScheme.surface)
                .border(1.dp, MaterialTheme.colorScheme.outline, RoundedCornerShape(16.dp)).padding(16.dp),
            verticalAlignment = Alignment.CenterVertically,
        ) {
            Box(Modifier.size(48.dp).background(MaterialTheme.colorScheme.primary, CircleShape), contentAlignment = Alignment.Center) {
                Text((name.ifBlank { email }).take(1).uppercase(), color = Color.White, fontSize = 20.sp, fontWeight = FontWeight.SemiBold)
            }
            Spacer(Modifier.width(14.dp))
            Column {
                if (name.isNotBlank()) Text(name, fontSize = 16.sp, fontWeight = FontWeight.SemiBold)
                Text(email, fontSize = 14.sp, color = MaterialTheme.colorScheme.onSurfaceVariant)
            }
        }
        Row(
            Modifier.fillMaxWidth().clip(RoundedCornerShape(16.dp)).background(MaterialTheme.colorScheme.surface)
                .border(1.dp, MaterialTheme.colorScheme.outline, RoundedCornerShape(16.dp)).padding(16.dp),
            verticalAlignment = Alignment.CenterVertically,
        ) {
            val (label, color) = when (sync) {
                SyncState.Ok -> R.string.sync_ok to Palette.Ok
                SyncState.Running -> R.string.sync_running to MaterialTheme.colorScheme.primary
                SyncState.Offline -> R.string.sync_offline to Palette.Warn
                SyncState.Error -> R.string.sync_error to Palette.Bad
                SyncState.Idle -> R.string.sync_idle to MaterialTheme.colorScheme.onSurfaceVariant
            }
            Box(Modifier.size(10.dp).background(color, CircleShape))
            Spacer(Modifier.width(10.dp))
            Text(stringResource(label), Modifier.weight(1f), fontSize = 15.sp)
            OutlinedButton({ vm.sync() }, enabled = sync != SyncState.Running) {
                Icon(Icons.Outlined.Sync, null, Modifier.size(18.dp)); Spacer(Modifier.width(6.dp)); Text(stringResource(R.string.sync_now))
            }
        }
        val activity = LocalActivity.current as? MainActivity
        val language = currentLocale().language
        Row(
            Modifier.fillMaxWidth().clip(RoundedCornerShape(16.dp)).background(MaterialTheme.colorScheme.surface)
                .border(1.dp, MaterialTheme.colorScheme.outline, RoundedCornerShape(16.dp)).padding(16.dp),
            verticalAlignment = Alignment.CenterVertically,
        ) {
            Text(stringResource(R.string.language), Modifier.weight(1f), fontSize = 15.sp)
            SingleChoiceSegmentedButtonRow {
                listOf("en", "es", "pt").forEachIndexed { index, tag ->
                    SegmentedButton(
                        selected = language == tag, onClick = { activity?.changeLanguage(tag) },
                        shape = SegmentedButtonDefaults.itemShape(index, 3),
                    ) { Text(tag.uppercase(java.util.Locale.ROOT)) }
                }
            }
        }
        Row(
            Modifier.fillMaxWidth().clip(RoundedCornerShape(16.dp)).background(MaterialTheme.colorScheme.surface)
                .border(1.dp, MaterialTheme.colorScheme.outline, RoundedCornerShape(16.dp)).padding(16.dp),
            verticalAlignment = Alignment.CenterVertically,
        ) {
            Text(stringResource(R.string.theme_set), Modifier.weight(1f), fontSize = 15.sp)
            SingleChoiceSegmentedButtonRow {
                ThemeChoice.entries.forEachIndexed { index, choice ->
                    SegmentedButton(
                        selected = theme == choice, onClick = { onTheme(choice) },
                        shape = SegmentedButtonDefaults.itemShape(index, ThemeChoice.entries.size),
                    ) { Text(stringResource(when (choice) { ThemeChoice.System -> R.string.theme_system; ThemeChoice.Light -> R.string.theme_light; ThemeChoice.Dark -> R.string.theme_dark })) }
                }
            }
        }
        OutlinedButton({ confirm = true }, Modifier.fillMaxWidth().height(48.dp)) {
            Icon(Icons.AutoMirrored.Outlined.Logout, null, Modifier.size(18.dp)); Spacer(Modifier.width(8.dp)); Text(stringResource(R.string.sign_out))
        }
        if (signOutBlocked && sync != SyncState.Ok) {
            Text(stringResource(R.string.sign_out_pending), color = MaterialTheme.colorScheme.error)
        }
        Text("Estudio ${BuildConfig.VERSION_NAME}", Modifier.fillMaxWidth().padding(top = 8.dp), fontSize = 13.sp, color = MaterialTheme.colorScheme.onSurfaceVariant)
    }

    if (confirm) ConfirmDialog(stringResource(R.string.sign_out_q), stringResource(R.string.sign_out), { confirm = false; vm.signOut() }, { confirm = false }, danger = false)
}
