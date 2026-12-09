package com.jdswe.estudio.feature.habits

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.aspectRatio
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.outlined.Add
import androidx.compose.material.icons.outlined.LocalFireDepartment
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.Button
import androidx.compose.material3.ExtendedFloatingActionButton
import androidx.compose.material3.FilterChip
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Scaffold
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
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.res.pluralStringResource
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.jdswe.estudio.R
import com.jdswe.estudio.domain.Habit
import com.jdswe.estudio.domain.streak
import com.jdswe.estudio.ui.ConfirmDialog
import com.jdswe.estudio.ui.EmptyState
import com.jdswe.estudio.navigation.MainViewModel
import com.jdswe.estudio.ui.currentLocale
import java.time.LocalDate
import java.time.format.TextStyle

private val ICONS = listOf("📖", "🧠", "💧", "🏃", "😴", "🧘", "✍️", "💻", "🎸", "🍎")

@Composable
fun HabitsScreen(vm: MainViewModel) {
    val habits by vm.habits.collectAsState()
    var editing by remember { mutableStateOf<Habit?>(null) }
    var creating by remember { mutableStateOf(false) }
    val today = LocalDate.now()
    val locale = currentLocale()
    val days = (6 downTo 0).map { today.minusDays(it.toLong()) }

    Scaffold(
        containerColor = Color.Transparent,
        floatingActionButton = {
            ExtendedFloatingActionButton(
                onClick = { creating = true }, icon = { Icon(Icons.Outlined.Add, null) }, text = { Text(stringResource(R.string.new_habit)) },
                containerColor = MaterialTheme.colorScheme.primary, contentColor = Color.White,
            )
        },
    ) { pad ->
        LazyColumn(
            Modifier.fillMaxSize().padding(pad),
            contentPadding = PaddingValues(16.dp, 16.dp, 16.dp, 96.dp),
            verticalArrangement = Arrangement.spacedBy(10.dp),
        ) {
            item {
                Text(stringResource(R.string.nav_habits), fontSize = 28.sp, fontWeight = FontWeight.SemiBold)
                Text(stringResource(R.string.habits_sub), color = MaterialTheme.colorScheme.onSurfaceVariant, fontSize = 15.sp)
                Spacer(Modifier.height(6.dp))
            }
            if (habits.isEmpty()) item { EmptyState(Icons.Outlined.LocalFireDepartment, stringResource(R.string.empty_habits)) }
            items(habits, key = { it.id }) { h ->
                Column(
                    Modifier.fillMaxWidth().clip(RoundedCornerShape(16.dp)).background(MaterialTheme.colorScheme.surface)
                        .border(1.dp, MaterialTheme.colorScheme.outline, RoundedCornerShape(16.dp)).padding(14.dp),
                ) {
                    Row(Modifier.fillMaxWidth().clickable { editing = h }, verticalAlignment = Alignment.CenterVertically) {
                        Text("${h.icon} ${h.name}".trim(), Modifier.weight(1f), fontSize = 16.sp, fontWeight = FontWeight.Medium)
                        Text(streak(h.log, today).let { pluralStringResource(R.plurals.streak_days, it, it) }, fontSize = 13.sp, color = MaterialTheme.colorScheme.onSurfaceVariant)
                    }
                    Spacer(Modifier.height(12.dp))
                    Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                        days.forEach { d ->
                            val on = d in h.log
                            Box(
                                Modifier.weight(1f).aspectRatio(1f).clip(RoundedCornerShape(10.dp))
                                    .background(if (on) MaterialTheme.colorScheme.primary else MaterialTheme.colorScheme.surfaceVariant)
                                    .border(1.dp, if (on) Color.Transparent else MaterialTheme.colorScheme.outline, RoundedCornerShape(10.dp))
                                    .clickable { vm.toggleHabitDay(h, d) },
                                contentAlignment = Alignment.Center,
                            ) {
                                Text(
                                    d.dayOfWeek.getDisplayName(TextStyle.NARROW, locale), fontSize = 13.sp, fontWeight = FontWeight.SemiBold,
                                    color = if (on) Color.White else MaterialTheme.colorScheme.onSurfaceVariant,
                                )
                            }
                        }
                    }
                }
            }
        }
    }

    if (creating || editing != null) HabitDialog(editing, onDismiss = { creating = false; editing = null }, onSave = { name, icon ->
        vm.saveHabit(editing?.id, name, icon); creating = false; editing = null
    }, onDelete = { vm.deleteHabit(it); editing = null })
}

@Composable
private fun HabitDialog(habit: Habit?, onDismiss: () -> Unit, onSave: (String, String) -> Unit, onDelete: (String) -> Unit) {
    var name by remember { mutableStateOf(habit?.name.orEmpty()) }
    var icon by remember { mutableStateOf(habit?.icon?.ifBlank { null } ?: ICONS.first()) }
    var confirm by remember { mutableStateOf(false) }
    AlertDialog(
        onDismissRequest = onDismiss,
        containerColor = MaterialTheme.colorScheme.surface,
        title = { Text(stringResource(if (habit == null) R.string.new_habit else R.string.edit_habit)) },
        text = {
            Column(verticalArrangement = Arrangement.spacedBy(12.dp)) {
                OutlinedTextField(name, { name = it }, Modifier.fillMaxWidth(), singleLine = true, label = { Text(stringResource(R.string.name)) })
                Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(4.dp)) {
                    ICONS.take(5).forEach { FilterChip(icon == it, { icon = it }, { Text(it) }) }
                }
                Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(4.dp)) {
                    ICONS.drop(5).forEach { FilterChip(icon == it, { icon = it }, { Text(it) }) }
                }
            }
        },
        confirmButton = { Button({ onSave(name, icon) }, enabled = name.isNotBlank()) { Text(stringResource(R.string.save)) } },
        dismissButton = {
            Row {
                if (habit != null) TextButton({ confirm = true }) { Text(stringResource(R.string.delete), color = MaterialTheme.colorScheme.error) }
                TextButton(onDismiss) { Text(stringResource(R.string.cancel)) }
            }
        },
    )
    if (confirm && habit != null) ConfirmDialog(stringResource(R.string.delete_habit_q), stringResource(R.string.delete), { confirm = false; onDelete(habit.id) }, { confirm = false })
}
