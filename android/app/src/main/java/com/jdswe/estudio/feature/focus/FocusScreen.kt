package com.jdswe.estudio.feature.focus

import android.Manifest
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.os.Build
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.Canvas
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
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.selection.selectable
import androidx.compose.foundation.selection.selectableGroup
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.outlined.Bolt
import androidx.compose.material.icons.outlined.Coffee
import androidx.compose.material.icons.outlined.MusicNote
import androidx.compose.material.icons.outlined.Pause
import androidx.compose.material.icons.outlined.PlayArrow
import androidx.compose.material.icons.outlined.Refresh
import androidx.compose.material.icons.outlined.SelfImprovement
import androidx.compose.material.icons.outlined.SkipNext
import androidx.compose.material.icons.outlined.WaterDrop
import androidx.compose.material3.Button
import androidx.compose.material3.DropdownMenu
import androidx.compose.material3.DropdownMenuItem
import androidx.compose.material3.FilterChip
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.Text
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
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.res.pluralStringResource
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.core.content.ContextCompat
import com.jdswe.estudio.EstudioApp
import com.jdswe.estudio.LofiService
import com.jdswe.estudio.R
import com.jdswe.estudio.domain.FocusMode
import com.jdswe.estudio.domain.clockText
import com.jdswe.estudio.domain.durationMinutes
import com.jdswe.estudio.domain.progress
import java.time.LocalDate

@Composable
fun FocusScreen(vm: FocusViewModel) {
    val timer by vm.timer.collectAsState()
    val settings by vm.settings.collectAsState()
    val tasks by vm.tasks.collectAsState()
    val sessions by vm.sessions.collectAsState()
    val today = LocalDate.now()
    val pomos = sessions.count { it.mode == "focus" && it.day == today }

    val duration = durationMinutes(timer.mode, settings.focus) * 60_000L
    val total = if (timer.totalMs > 0) timer.totalMs else duration
    val remaining = if (timer.running || timer.remainingMs > 0) timer.remainingMs else duration

    val context = LocalContext.current
    val colors = MaterialTheme.colorScheme
    val askNotifications = rememberLauncherForActivityResult(ActivityResultContracts.RequestPermission()) { }
    val ensureNotifications = {
        if (Build.VERSION.SDK_INT >= 33 &&
            ContextCompat.checkSelfPermission(context, Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED
        ) askNotifications.launch(Manifest.permission.POST_NOTIFICATIONS)
    }
    val start = { ensureNotifications(); vm.start() }

    Column(
        Modifier.background(Brush.verticalGradient(listOf(colors.primary.copy(alpha = 0.14f), Color.Transparent)))
            .verticalScroll(rememberScrollState()).padding(16.dp),
        horizontalAlignment = Alignment.CenterHorizontally,
        verticalArrangement = Arrangement.spacedBy(16.dp),
    ) {
        Text(stringResource(R.string.nav_focus), Modifier.fillMaxWidth(), fontSize = 28.sp, fontWeight = FontWeight.SemiBold)

        Box(Modifier.padding(vertical = 12.dp), contentAlignment = Alignment.Center) {
            val track = MaterialTheme.colorScheme.outlineVariant
            val accent = MaterialTheme.colorScheme.primary
            Canvas(Modifier.size(230.dp)) {
                val stroke = 12.dp.toPx()
                drawCircle(track, style = androidx.compose.ui.graphics.drawscope.Stroke(stroke))
                drawArc(
                    accent, startAngle = -90f, sweepAngle = 360f * progress(remaining, total), useCenter = false,
                    style = androidx.compose.ui.graphics.drawscope.Stroke(stroke, cap = androidx.compose.ui.graphics.StrokeCap.Round),
                )
            }
            Column(horizontalAlignment = Alignment.CenterHorizontally) {
                Text(clockText(remaining), fontSize = 46.sp, fontWeight = FontWeight.Medium)
                Text(
                    stringResource(
                        when (timer.mode) {
                            FocusMode.Focus -> R.string.focus_mode_focus
                            FocusMode.ShortBreak -> R.string.focus_mode_short
                            FocusMode.LongBreak -> R.string.focus_mode_long
                        },
                    ),
                    color = MaterialTheme.colorScheme.onSurfaceVariant, fontSize = 15.sp,
                )
            }
        }

        FocusModeSelector(timer.mode, timer.running, vm::selectMode)

        Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(12.dp)) {
            Button(
                { if (timer.running) vm.pause() else start() },
                Modifier.weight(1f).height(50.dp), shape = RoundedCornerShape(12.dp),
            ) {
                Icon(if (timer.running) Icons.Outlined.Pause else Icons.Outlined.PlayArrow, null, Modifier.size(20.dp))
                Spacer(Modifier.width(8.dp))
                Text(stringResource(if (timer.running) R.string.focus_pause else R.string.focus_start), fontSize = 16.sp)
            }
            OutlinedButton({ vm.reset() }, Modifier.height(50.dp), shape = RoundedCornerShape(12.dp), enabled = timer.running || timer.remainingMs > 0) {
                Icon(Icons.Outlined.Refresh, null, Modifier.size(18.dp))
                Spacer(Modifier.width(6.dp))
                Text(stringResource(R.string.focus_reset))
            }
        }

        val selected = tasks.firstOrNull { it.id == timer.taskId }
        var expanded by remember { mutableStateOf(false) }
        Box(Modifier.fillMaxWidth()) {
            OutlinedButton({ expanded = true }, Modifier.fillMaxWidth().height(48.dp), shape = RoundedCornerShape(12.dp), enabled = !timer.running) {
                Text(stringResource(R.string.focus_task) + ": " + (selected?.title ?: stringResource(R.string.focus_no_task)), maxLines = 1)
            }
            DropdownMenu(expanded, { expanded = false }) {
                DropdownMenuItem({ Text(stringResource(R.string.focus_no_task)) }, { vm.selectTask(""); expanded = false })
                tasks.forEach { t ->
                    DropdownMenuItem({ Text(t.title) }, { vm.selectTask(t.id); expanded = false })
                }
            }
        }

        Text(
            pluralStringResource(R.plurals.focus_today_n, pomos, pomos),
            color = MaterialTheme.colorScheme.onSurfaceVariant, fontSize = 14.sp,
        )
        LofiCard(ensureNotifications)
    }
}

@Composable
private fun FocusModeSelector(selectedMode: FocusMode, running: Boolean, onSelect: (FocusMode) -> Unit) {
    val colors = MaterialTheme.colorScheme
    val modes = listOf(
        Triple(FocusMode.Focus, Icons.Outlined.Bolt, R.string.focus_mode_focus),
        Triple(FocusMode.ShortBreak, Icons.Outlined.Coffee, R.string.focus_mode_short),
        Triple(FocusMode.LongBreak, Icons.Outlined.SelfImprovement, R.string.focus_mode_long),
    )
    Row(
        Modifier.fillMaxWidth().selectableGroup(),
        horizontalArrangement = Arrangement.spacedBy(8.dp),
    ) {
        modes.forEach { (mode, icon, label) ->
            val selected = selectedMode == mode
            val shape = RoundedCornerShape(18.dp)
            Column(
                Modifier.weight(1f).height(72.dp).clip(shape)
                    .background(if (selected) colors.primaryContainer else colors.surfaceVariant)
                    .border(1.dp, if (selected) colors.primary.copy(alpha = 0.7f) else colors.outline, shape)
                    .selectable(selected, enabled = !running, role = Role.RadioButton) { onSelect(mode) }
                    .padding(horizontal = 4.dp, vertical = 8.dp),
                horizontalAlignment = Alignment.CenterHorizontally,
                verticalArrangement = Arrangement.spacedBy(4.dp),
            ) {
                Icon(icon, null, Modifier.size(20.dp), tint = if (selected) colors.primary else colors.onSurfaceVariant)
                Text(
                    stringResource(label),
                    color = if (selected) colors.onPrimaryContainer else colors.onSurfaceVariant,
                    fontSize = 12.sp,
                    fontWeight = if (selected) FontWeight.SemiBold else FontWeight.Medium,
                    maxLines = 1,
                    overflow = TextOverflow.Ellipsis,
                )
            }
        }
    }
}

/** Lofi music controls; the player itself lives in the foreground service. */
@Composable
private fun LofiCard(onRequestNotifications: () -> Unit) {
    val context = LocalContext.current
    val lofi = (context.applicationContext as EstudioApp).container.lofi
    val state by lofi.state.collectAsState()
    val colors = MaterialTheme.colorScheme
    val shape = RoundedCornerShape(20.dp)
    fun send(action: String?, foreground: Boolean) {
        val i = Intent(context, LofiService::class.java).setAction(action)
        if (foreground) ContextCompat.startForegroundService(context, i) else context.startService(i)
    }
    Column(
        Modifier.fillMaxWidth().clip(shape)
            .background(Brush.linearGradient(listOf(colors.primaryContainer, colors.surfaceVariant)))
            .border(1.dp, colors.primary.copy(alpha = 0.22f), shape)
            .padding(14.dp),
        verticalArrangement = Arrangement.spacedBy(8.dp),
    ) {
        Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(12.dp)) {
            Box(
                Modifier.size(44.dp).clip(RoundedCornerShape(14.dp)).background(colors.primary.copy(alpha = 0.14f)),
                contentAlignment = Alignment.Center,
            ) {
                Icon(Icons.Outlined.MusicNote, null, Modifier.size(22.dp), tint = colors.primary)
            }
            Column(Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(3.dp)) {
                Text(stringResource(R.string.lofi_title), fontSize = 15.sp, fontWeight = FontWeight.SemiBold)
                Text(state.trackName, fontSize = 13.sp, color = colors.onSurfaceVariant, maxLines = 1)
                Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(5.dp)) {
                    Box(Modifier.size(6.dp).background(if (state.playing) colors.primary else colors.outline, CircleShape))
                    Text(
                        stringResource(if (state.playing) R.string.lofi_playing else R.string.lofi_paused),
                        fontSize = 12.sp,
                        color = if (state.playing) colors.primary else colors.onSurfaceVariant,
                    )
                }
            }
            IconButton(
                onClick = {
                    if (!state.playing) onRequestNotifications()
                    send(if (state.playing) LofiService.ACTION_PAUSE else null, !state.playing)
                },
                modifier = Modifier.size(48.dp).background(colors.primary, CircleShape),
            ) {
                Icon(
                    if (state.playing) Icons.Outlined.Pause else Icons.Outlined.PlayArrow,
                    stringResource(if (state.playing) R.string.focus_pause else R.string.lofi_play),
                    tint = colors.onPrimary,
                )
            }
        }
        Row(verticalAlignment = Alignment.CenterVertically) {
            FilterChip(
                selected = state.rain,
                onClick = { send(LofiService.ACTION_RAIN, false) },
                label = { Text(stringResource(R.string.lofi_rain), maxLines = 1) },
                leadingIcon = {
                    Icon(
                        Icons.Outlined.WaterDrop,
                        null,
                        Modifier.size(18.dp),
                        tint = if (state.rain) colors.primary else colors.onSurfaceVariant,
                    )
                },
            )
            Spacer(Modifier.weight(1f))
            Text(stringResource(R.string.lofi_next), fontSize = 13.sp, color = colors.onSurfaceVariant, maxLines = 1)
            IconButton(onClick = { send(LofiService.ACTION_NEXT, false) }) {
                Icon(Icons.Outlined.SkipNext, stringResource(R.string.lofi_next))
            }
        }
    }
}
