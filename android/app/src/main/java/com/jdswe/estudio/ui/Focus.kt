package com.jdswe.estudio.ui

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
import androidx.compose.foundation.layout.statusBarsPadding
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.outlined.Pause
import androidx.compose.material.icons.outlined.PlayArrow
import androidx.compose.material.icons.outlined.Refresh
import androidx.compose.material.icons.outlined.SkipNext
import androidx.compose.material.icons.outlined.WaterDrop
import androidx.compose.material3.Button
import androidx.compose.material3.DropdownMenu
import androidx.compose.material3.DropdownMenuItem
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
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
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.res.pluralStringResource
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.text.font.FontWeight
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
    val askNotifications = rememberLauncherForActivityResult(ActivityResultContracts.RequestPermission()) { }
    val ensureNotifications = {
        if (Build.VERSION.SDK_INT >= 33 &&
            ContextCompat.checkSelfPermission(context, Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED
        ) askNotifications.launch(Manifest.permission.POST_NOTIFICATIONS)
    }
    val start = { ensureNotifications(); vm.start() }

    Column(
        Modifier.statusBarsPadding().verticalScroll(rememberScrollState()).padding(16.dp),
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

        SingleChoiceSegmentedButtonRow(Modifier.fillMaxWidth()) {
            FocusMode.entries.forEachIndexed { index, mode ->
                SegmentedButton(
                    selected = timer.mode == mode, onClick = { vm.selectMode(mode) },
                    shape = SegmentedButtonDefaults.itemShape(index, FocusMode.entries.size),
                    enabled = !timer.running,
                ) {
                    Text(
                        stringResource(
                            when (mode) {
                                FocusMode.Focus -> R.string.focus_mode_focus
                                FocusMode.ShortBreak -> R.string.focus_mode_short
                                FocusMode.LongBreak -> R.string.focus_mode_long
                            },
                        ),
                        maxLines = 1,
                    )
                }
            }
        }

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

/** Lofi music controls; the player itself lives in the foreground service. */
@Composable
private fun LofiCard(onRequestNotifications: () -> Unit) {
    val context = LocalContext.current
    val lofi = (context.applicationContext as EstudioApp).container.lofi
    val state by lofi.state.collectAsState()
    fun send(action: String?, foreground: Boolean) {
        val i = Intent(context, LofiService::class.java).setAction(action)
        if (foreground) ContextCompat.startForegroundService(context, i) else context.startService(i)
    }
    Row(
        Modifier.fillMaxWidth().clip(RoundedCornerShape(12.dp)).background(MaterialTheme.colorScheme.surface)
            .border(1.dp, MaterialTheme.colorScheme.outline, RoundedCornerShape(12.dp)).padding(horizontal = 8.dp, vertical = 4.dp),
        verticalAlignment = Alignment.CenterVertically,
    ) {
        IconButton({
            if (!state.playing) onRequestNotifications()
            send(if (state.playing) LofiService.ACTION_PAUSE else null, !state.playing)
        }) {
            Icon(
                if (state.playing) Icons.Outlined.Pause else Icons.Outlined.PlayArrow,
                stringResource(if (state.playing) R.string.focus_pause else R.string.lofi_play),
            )
        }
        Column(Modifier.weight(1f)) {
            Text(stringResource(R.string.lofi_title), fontSize = 15.sp, fontWeight = FontWeight.Medium)
            Text(state.trackName, fontSize = 13.sp, color = MaterialTheme.colorScheme.onSurfaceVariant)
        }
        IconButton({ send(LofiService.ACTION_NEXT, false) }) {
            Icon(Icons.Outlined.SkipNext, stringResource(R.string.lofi_next))
        }
        IconButton({ send(LofiService.ACTION_RAIN, false) }) {
            Icon(
                Icons.Outlined.WaterDrop, stringResource(R.string.lofi_rain),
                tint = if (state.rain) MaterialTheme.colorScheme.primary else MaterialTheme.colorScheme.onSurfaceVariant,
            )
        }
    }
}
