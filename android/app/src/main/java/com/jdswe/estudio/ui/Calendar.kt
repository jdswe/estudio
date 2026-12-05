package com.jdswe.estudio.ui

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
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
import androidx.compose.material.icons.automirrored.outlined.ArrowBack
import androidx.compose.material.icons.outlined.ChevronLeft
import androidx.compose.material.icons.outlined.ChevronRight
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.SegmentedButton
import androidx.compose.material3.SegmentedButtonDefaults
import androidx.compose.material3.SingleChoiceSegmentedButtonRow
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableLongStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.res.pluralStringResource
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.jdswe.estudio.R
import com.jdswe.estudio.domain.BlockKind
import com.jdswe.estudio.domain.ScheduleBlock
import com.jdswe.estudio.domain.clock
import com.jdswe.estudio.domain.dayBlocks
import com.jdswe.estudio.domain.durationLabel
import com.jdswe.estudio.domain.freeSlots
import com.jdswe.estudio.domain.weekDays
import java.time.LocalDate
import java.time.LocalTime
import java.time.format.DateTimeFormatter
import java.time.format.FormatStyle

@Composable
fun CalendarScreen(vm: CalendarViewModel, onBack: () -> Unit) {
    val classes by vm.classes.collectAsState()
    val events by vm.events.collectAsState()
    val settings by vm.settings.collectAsState()
    val today = LocalDate.now()
    var selectedEpoch by rememberSaveable { mutableLongStateOf(today.toEpochDay()) }
    var week by rememberSaveable { mutableStateOf(false) }
    val selected = LocalDate.ofEpochDay(selectedEpoch)
    val blocks = dayBlocks(selected, classes, events)
    val free = freeSlots(
        selected, blocks, settings.dayFrom * 60, settings.dayTo * 60,
        today, LocalTime.now().let { it.hour * 60 + it.minute },
    )
    val locale = currentLocale()
    val dateFormat = DateTimeFormatter.ofLocalizedDate(FormatStyle.MEDIUM).withLocale(locale)
    val dayFormat = DateTimeFormatter.ofPattern("EEE", locale)

    Column(
        Modifier.statusBarsPadding().verticalScroll(rememberScrollState()).padding(16.dp),
        verticalArrangement = Arrangement.spacedBy(12.dp),
    ) {
        Row(verticalAlignment = Alignment.CenterVertically) {
            IconButton(onBack) { Icon(Icons.AutoMirrored.Outlined.ArrowBack, stringResource(R.string.back)) }
            Text(stringResource(R.string.calendar_title), fontSize = 26.sp, fontWeight = FontWeight.SemiBold)
        }
        SingleChoiceSegmentedButtonRow(Modifier.fillMaxWidth()) {
            listOf(false, true).forEachIndexed { index, isWeek ->
                SegmentedButton(
                    selected = week == isWeek, onClick = { week = isWeek },
                    shape = SegmentedButtonDefaults.itemShape(index, 2),
                ) { Text(stringResource(if (isWeek) R.string.calendar_week else R.string.calendar_day)) }
            }
        }
        if (week) {
            WeekList(weekDays(selected), classes, events, dayFormat, locale) { selectedEpoch = it.toEpochDay() }
        } else {
            Row(Modifier.fillMaxWidth(), verticalAlignment = Alignment.CenterVertically) {
                IconButton({ selectedEpoch -= 1 }) { Icon(Icons.Outlined.ChevronLeft, stringResource(R.string.calendar_prev)) }
                Text(
                    dateFormat.format(selected), Modifier.weight(1f), fontSize = 16.sp, fontWeight = FontWeight.Medium,
                )
                if (selected != today) TextButton({ selectedEpoch = today.toEpochDay() }) { Text(stringResource(R.string.calendar_today)) }
                IconButton({ selectedEpoch += 1 }) { Icon(Icons.Outlined.ChevronRight, stringResource(R.string.calendar_next)) }
            }
            if (blocks.isEmpty() && free.isEmpty()) {
                Text(stringResource(R.string.calendar_empty), color = MaterialTheme.colorScheme.onSurfaceVariant)
            }
            blocks.forEach { BlockRow(it) }
            free.forEach { slot ->
                Row(
                    Modifier.fillMaxWidth().clip(RoundedCornerShape(12.dp))
                        .border(1.dp, MaterialTheme.colorScheme.outline, RoundedCornerShape(12.dp)).padding(12.dp),
                    verticalAlignment = Alignment.CenterVertically,
                ) {
                    Text(clock(slot.first) + " – " + clock(slot.last), fontSize = 13.sp, color = MaterialTheme.colorScheme.onSurfaceVariant)
                    Spacer(Modifier.width(12.dp))
                    Text(
                        stringResource(R.string.calendar_free) + " · " + durationLabel(slot.last - slot.first),
                        Modifier.weight(1f), fontSize = 14.sp,
                    )
                }
            }
        }
    }
}

@Composable
private fun BlockRow(block: ScheduleBlock) {
    val accent = if (block.kind == BlockKind.Class) MaterialTheme.colorScheme.primary else MaterialTheme.colorScheme.tertiary
    Row(
        Modifier.fillMaxWidth().clip(RoundedCornerShape(12.dp))
            .background(MaterialTheme.colorScheme.surface)
            .border(1.dp, MaterialTheme.colorScheme.outline, RoundedCornerShape(12.dp)).padding(12.dp),
        verticalAlignment = Alignment.CenterVertically,
    ) {
        Box(Modifier.width(4.dp).height(36.dp).clip(CircleShape).background(accent))
        Spacer(Modifier.width(12.dp))
        Column(Modifier.weight(1f)) {
            Text(block.title, fontSize = 15.sp, fontWeight = FontWeight.Medium)
            if (block.subtitle.isNotBlank()) {
                Text(block.subtitle, fontSize = 13.sp, color = MaterialTheme.colorScheme.onSurfaceVariant, maxLines = 1, overflow = TextOverflow.Ellipsis)
            }
        }
        Text(clock(block.start) + " – " + clock(block.end), fontSize = 13.sp, color = MaterialTheme.colorScheme.onSurfaceVariant)
    }
}

@Composable
private fun WeekList(
    days: List<LocalDate>,
    classes: List<com.jdswe.estudio.domain.WeeklyClass>,
    events: List<com.jdswe.estudio.domain.CalendarEvent>,
    dayFormat: DateTimeFormatter,
    locale: java.util.Locale,
    onPick: (LocalDate) -> Unit,
) {
    val dateFormat = DateTimeFormatter.ofLocalizedDate(FormatStyle.SHORT).withLocale(locale)
    val today = LocalDate.now()
    days.forEach { date ->
        val blocks = dayBlocks(date, classes, events)
        Column(
            Modifier.fillMaxWidth().clip(RoundedCornerShape(12.dp))
                .background(if (date == today) MaterialTheme.colorScheme.primaryContainer else MaterialTheme.colorScheme.surface)
                .border(1.dp, MaterialTheme.colorScheme.outline, RoundedCornerShape(12.dp))
                .clickable { onPick(date) }.padding(12.dp),
        ) {
            Text(
                dayFormat.format(date).replaceFirstChar { it.titlecase(locale) } + " · " + dateFormat.format(date),
                fontSize = 15.sp, fontWeight = FontWeight.SemiBold,
            )
            Spacer(Modifier.height(4.dp))
            if (blocks.isEmpty()) {
                Text(stringResource(R.string.calendar_empty), fontSize = 13.sp, color = MaterialTheme.colorScheme.onSurfaceVariant)
            }
            blocks.take(4).forEach { b ->
                Text(clock(b.start) + "  " + b.title, fontSize = 13.sp, maxLines = 1, overflow = TextOverflow.Ellipsis)
            }
            if (blocks.size > 4) {
                Text(pluralStringResource(R.plurals.calendar_more, blocks.size - 4, blocks.size - 4), fontSize = 13.sp, color = MaterialTheme.colorScheme.onSurfaceVariant)
            }
        }
    }
}
