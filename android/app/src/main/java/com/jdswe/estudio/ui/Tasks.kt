package com.jdswe.estudio.ui

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.navigationBarsPadding
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.statusBarsPadding
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.outlined.Add
import androidx.compose.material.icons.outlined.CalendarToday
import androidx.compose.material.icons.outlined.Check
import androidx.compose.material.icons.outlined.Close
import androidx.compose.material.icons.outlined.Inbox
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.DatePicker
import androidx.compose.material3.DatePickerDialog
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.ExtendedFloatingActionButton
import androidx.compose.material3.FilterChip
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.ModalBottomSheet
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Scaffold
import androidx.compose.material3.SegmentedButton
import androidx.compose.material3.SegmentedButtonDefaults
import androidx.compose.material3.SingleChoiceSegmentedButtonRow
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.material3.pulltorefresh.PullToRefreshBox
import androidx.compose.material3.rememberDatePickerState
import androidx.compose.material3.SheetValue
import androidx.compose.material3.rememberBottomSheetState
import androidx.compose.runtime.Composable
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextDecoration
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.jdswe.estudio.R
import com.jdswe.estudio.data.SyncState
import com.jdswe.estudio.domain.Task
import com.jdswe.estudio.domain.TaskGroup
import com.jdswe.estudio.domain.group
import com.jdswe.estudio.ui.theme.Palette
import java.time.Instant
import java.time.LocalDate
import java.time.ZoneOffset
import java.time.format.DateTimeFormatter
import java.time.format.FormatStyle

private val groupLabels = mapOf(
    TaskGroup.Overdue to R.string.group_overdue,
    TaskGroup.Today to R.string.group_today,
    TaskGroup.ThisWeek to R.string.group_week,
    TaskGroup.Later to R.string.group_later,
    TaskGroup.NoDate to R.string.group_nodate,
)

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun TasksScreen(vm: MainViewModel) {
    val tasks by vm.tasks.collectAsState()
    val sync by vm.syncState.collectAsState()
    var showDone by rememberSaveable { mutableStateOf(false) }
    var editing by remember { mutableStateOf<Task?>(null) }
    var creating by rememberSaveable { mutableStateOf(false) }
    val today = LocalDate.now()

    Scaffold(
        containerColor = MaterialTheme.colorScheme.background,
        floatingActionButton = {
            ExtendedFloatingActionButton(
                onClick = { creating = true },
                icon = { Icon(Icons.Outlined.Add, null) },
                text = { Text(stringResource(R.string.new_task)) },
                containerColor = MaterialTheme.colorScheme.primary, contentColor = Color.White,
            )
        },
    ) { pad ->
        PullToRefreshBox(sync == SyncState.Running, onRefresh = { vm.sync() }, modifier = Modifier.padding(pad)) {
            val open = tasks.filter { !it.done }
            val shown = if (showDone) tasks.filter { it.done } else open
            LazyColumn(
                Modifier.fillMaxSize().statusBarsPadding(),
                contentPadding = androidx.compose.foundation.layout.PaddingValues(16.dp, 16.dp, 16.dp, 96.dp),
                verticalArrangement = Arrangement.spacedBy(8.dp),
            ) {
                item {
                    Text(stringResource(R.string.nav_tasks), fontSize = 28.sp, fontWeight = FontWeight.SemiBold)
                    Text(
                        stringResource(R.string.tasks_summary, open.size, open.count { it.due?.isBefore(today) == true }),
                        color = MaterialTheme.colorScheme.onSurfaceVariant, fontSize = 15.sp,
                    )
                    Spacer(Modifier.height(12.dp))
                    Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        FilterChip(!showDone, { showDone = false }, { Text(stringResource(R.string.filter_open)) })
                        FilterChip(showDone, { showDone = true }, { Text(stringResource(R.string.filter_done)) })
                    }
                }
                if (shown.isEmpty()) item { EmptyState(Icons.Outlined.Inbox, stringResource(if (showDone) R.string.empty_done else R.string.empty_tasks)) }
                if (showDone) {
                    items(shown, key = { it.id }) { TaskRow(it, today, vm::toggleTask) { editing = it } }
                } else {
                    shown.groupBy { group(it, today) }.toSortedMap().forEach { (g, list) ->
                        item(key = "h$g") {
                            Text(
                                stringResource(groupLabels.getValue(g)).uppercase() + " · ${list.size}",
                                Modifier.padding(top = 14.dp, bottom = 2.dp, start = 4.dp),
                                fontSize = 12.5.sp, fontWeight = FontWeight.SemiBold, letterSpacing = 0.6.sp,
                                color = if (g == TaskGroup.Overdue) MaterialTheme.colorScheme.error else MaterialTheme.colorScheme.onSurfaceVariant,
                            )
                        }
                        items(list.sortedWith(compareBy<Task>({ it.due }, { -it.prio })), key = { it.id }) { TaskRow(it, today, vm::toggleTask) { editing = it } }
                    }
                }
            }
        }
    }

    if (creating || editing != null) {
        TaskSheet(
            task = editing,
            onDismiss = { creating = false; editing = null },
            onSave = { title, subject, due, prio, notes -> vm.saveTask(editing?.id, title, subject, due, prio, notes); creating = false; editing = null },
            onDelete = { id -> vm.deleteTask(id); editing = null },
        )
    }
}

@Composable
private fun TaskRow(t: Task, today: LocalDate, onToggle: (Task) -> Unit, onOpen: () -> Unit) {
    Row(
        Modifier.fillMaxWidth().clip(RoundedCornerShape(14.dp)).background(MaterialTheme.colorScheme.surface)
            .border(1.dp, MaterialTheme.colorScheme.outline, RoundedCornerShape(14.dp))
            .clickable(onClick = onOpen).padding(horizontal = 14.dp, vertical = 12.dp),
        verticalAlignment = Alignment.CenterVertically,
    ) {
        Box(
            Modifier.size(24.dp).clip(CircleShape)
                .background(if (t.done) Palette.Ok else Color.Transparent)
                .border(1.5.dp, if (t.done) Palette.Ok else MaterialTheme.colorScheme.outlineVariant, CircleShape)
                .clickable { onToggle(t) },
            contentAlignment = Alignment.Center,
        ) { if (t.done) Icon(Icons.Outlined.Check, stringResource(R.string.mark_open), Modifier.size(15.dp), tint = Color.White) }
        Spacer(Modifier.width(12.dp))
        Column(Modifier.weight(1f)) {
            Text(
                t.title.ifBlank { stringResource(R.string.untitled) }, fontSize = 15.sp, fontWeight = FontWeight.Medium,
                maxLines = 2, overflow = TextOverflow.Ellipsis,
                textDecoration = if (t.done) TextDecoration.LineThrough else null,
                color = if (t.done) MaterialTheme.colorScheme.onSurfaceVariant else MaterialTheme.colorScheme.onSurface,
            )
            val meta = listOfNotNull(
                t.due?.let { if (it == today) stringResource(R.string.today) else it.format(DateTimeFormatter.ofLocalizedDate(FormatStyle.MEDIUM)) }
                    ?.let { if (t.time.isNotBlank()) "$it · ${t.time}" else it },
                t.subject.takeIf { it.isNotBlank() },
            )
            if (meta.isNotEmpty()) Text(
                meta.joinToString(" · "), fontSize = 13.sp,
                color = if (!t.done && t.due?.isBefore(today) == true) MaterialTheme.colorScheme.error else MaterialTheme.colorScheme.onSurfaceVariant,
            )
        }
        if (t.prio == 3 && !t.done) PrioBadge()
    }
}

@Composable
private fun PrioBadge() {
    Text(
        stringResource(R.string.prio_high), Modifier.clip(RoundedCornerShape(6.dp)).background(Palette.Bad.copy(alpha = 0.14f)).padding(horizontal = 8.dp, vertical = 3.dp),
        color = Palette.Bad, fontSize = 12.sp, fontWeight = FontWeight.SemiBold,
    )
}

@OptIn(ExperimentalMaterial3Api::class)
@Composable
private fun TaskSheet(
    task: Task?,
    onDismiss: () -> Unit,
    onSave: (String, String, LocalDate?, Int, String) -> Unit,
    onDelete: (String) -> Unit,
) {
    var title by rememberSaveable { mutableStateOf(task?.title.orEmpty()) }
    var subject by rememberSaveable { mutableStateOf(task?.subject.orEmpty()) }
    var notes by rememberSaveable { mutableStateOf(task?.notes.orEmpty()) }
    var prio by rememberSaveable { mutableIntStateOf(task?.prio ?: 2) }
    var due by remember { mutableStateOf(if (task == null) LocalDate.now() else task.due) }
    var pickDate by remember { mutableStateOf(false) }
    var confirmDelete by remember { mutableStateOf(false) }

    ModalBottomSheet(onDismiss, sheetState = rememberBottomSheetState(SheetValue.Hidden, setOf(SheetValue.Hidden, SheetValue.Expanded)), containerColor = MaterialTheme.colorScheme.surface) {
        Column(Modifier.padding(horizontal = 20.dp).navigationBarsPadding().padding(bottom = 16.dp), verticalArrangement = Arrangement.spacedBy(12.dp)) {
            Text(stringResource(if (task == null) R.string.new_task else R.string.edit_task), fontSize = 20.sp, fontWeight = FontWeight.SemiBold)
            OutlinedTextField(title, { title = it }, Modifier.fillMaxWidth(), label = { Text(stringResource(R.string.title)) }, singleLine = true)
            OutlinedTextField(subject, { subject = it }, Modifier.fillMaxWidth(), label = { Text(stringResource(R.string.subject)) }, singleLine = true)
            Row(verticalAlignment = Alignment.CenterVertically) {
                OutlinedButton({ pickDate = true }, Modifier.weight(1f)) {
                    Icon(Icons.Outlined.CalendarToday, null, Modifier.size(18.dp)); Spacer(Modifier.width(8.dp))
                    Text(due?.format(DateTimeFormatter.ofLocalizedDate(FormatStyle.MEDIUM)) ?: stringResource(R.string.no_date))
                }
                if (due != null) IconButton({ due = null }) { Icon(Icons.Outlined.Close, stringResource(R.string.clear_date)) }
            }
            Text(stringResource(R.string.priority), fontSize = 13.sp, color = MaterialTheme.colorScheme.onSurfaceVariant)
            SingleChoiceSegmentedButtonRow(Modifier.fillMaxWidth()) {
                listOf(1 to R.string.prio_low, 2 to R.string.prio_medium, 3 to R.string.prio_high).forEachIndexed { i, (v, label) ->
                    SegmentedButton(prio == v, { prio = v }, SegmentedButtonDefaults.itemShape(i, 3)) { Text(stringResource(label)) }
                }
            }
            OutlinedTextField(notes, { notes = it }, Modifier.fillMaxWidth(), label = { Text(stringResource(R.string.notes)) }, minLines = 2)
            Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(8.dp), verticalAlignment = Alignment.CenterVertically) {
                if (task != null) TextButton({ confirmDelete = true }) { Text(stringResource(R.string.delete), color = MaterialTheme.colorScheme.error) }
                Spacer(Modifier.weight(1f))
                TextButton(onDismiss) { Text(stringResource(R.string.cancel)) }
                Button({ onSave(title, subject, due, prio, notes) }, enabled = title.isNotBlank()) { Text(stringResource(R.string.save)) }
            }
        }
    }

    if (pickDate) {
        val state = rememberDatePickerState(initialSelectedDateMillis = (due ?: LocalDate.now()).atStartOfDay().toInstant(ZoneOffset.UTC).toEpochMilli())
        DatePickerDialog(
            onDismissRequest = { pickDate = false },
            confirmButton = {
                TextButton({
                    state.selectedDateMillis?.let { due = Instant.ofEpochMilli(it).atZone(ZoneOffset.UTC).toLocalDate() }
                    pickDate = false
                }) { Text(stringResource(R.string.ok)) }
            },
            dismissButton = { TextButton({ pickDate = false }) { Text(stringResource(R.string.cancel)) } },
        ) { DatePicker(state) }
    }

    if (confirmDelete && task != null) {
        ConfirmDialog(
            text = stringResource(R.string.delete_task_q),
            confirm = stringResource(R.string.delete),
            onConfirm = { confirmDelete = false; onDelete(task.id) },
            onDismiss = { confirmDelete = false },
        )
    }
}

/** In-app confirmation that matches the theme, with a red action for destructive operations. */
@Composable
fun ConfirmDialog(text: String, confirm: String, onConfirm: () -> Unit, onDismiss: () -> Unit, danger: Boolean = true) {
    AlertDialog(
        onDismissRequest = onDismiss,
        containerColor = MaterialTheme.colorScheme.surface,
        text = { Text(text, fontSize = 15.sp) },
        confirmButton = {
            Button(
                onConfirm,
                colors = if (danger) ButtonDefaults.buttonColors(containerColor = MaterialTheme.colorScheme.error, contentColor = Color.White) else ButtonDefaults.buttonColors(),
            ) { Text(confirm) }
        },
        dismissButton = { TextButton(onDismiss) { Text(stringResource(R.string.cancel)) } },
    )
}

@Composable
fun EmptyState(icon: androidx.compose.ui.graphics.vector.ImageVector, text: String) {
    Column(Modifier.fillMaxWidth().padding(vertical = 48.dp), horizontalAlignment = Alignment.CenterHorizontally) {
        Box(
            Modifier.size(48.dp).clip(RoundedCornerShape(12.dp)).background(MaterialTheme.colorScheme.surfaceVariant)
                .border(1.dp, MaterialTheme.colorScheme.outline, RoundedCornerShape(12.dp)),
            contentAlignment = Alignment.Center,
        ) { Icon(icon, null, tint = MaterialTheme.colorScheme.onSurfaceVariant) }
        Spacer(Modifier.height(12.dp))
        Text(text, fontSize = 15.sp, color = MaterialTheme.colorScheme.onSurfaceVariant)
    }
}
