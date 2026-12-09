package com.jdswe.estudio.feature.home

import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.aspectRatio
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.outlined.AccessTime
import androidx.compose.material.icons.outlined.CalendarToday
import androidx.compose.material.icons.outlined.Folder
import androidx.compose.material.icons.outlined.ViewKanban
import androidx.compose.material.icons.outlined.Flag
import androidx.compose.material.icons.outlined.LocalFireDepartment
import androidx.compose.material.icons.outlined.TrackChanges
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.res.pluralStringResource
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.jdswe.estudio.R
import com.jdswe.estudio.domain.dayScore
import com.jdswe.estudio.domain.greet
import com.jdswe.estudio.domain.streak
import com.jdswe.estudio.domain.weekStart
import com.jdswe.estudio.navigation.MainViewModel
import com.jdswe.estudio.ui.Bit
import com.jdswe.estudio.ui.BitMood
import com.jdswe.estudio.ui.currentLocale
import com.jdswe.estudio.ui.theme.Palette
import java.time.LocalDate
import java.time.LocalDateTime
import java.time.format.DateTimeFormatter
import java.time.format.FormatStyle
import java.time.LocalTime
import java.time.format.TextStyle

@Composable
fun HomeScreen(vm: MainViewModel, onOpenTasks: () -> Unit, onOpenHabits: () -> Unit, onOpenCalendar: () -> Unit, onOpenBit: () -> Unit, onOpenFiles: () -> Unit, onOpenProjects: () -> Unit) {
    val classes by vm.classes.collectAsState()
    val tasks by vm.tasks.collectAsState()
    val habits by vm.habits.collectAsState()
    val sessions by vm.sessions.collectAsState()
    val settings by vm.settings.collectAsState()
    val session by vm.session.collectAsState()

    val today = LocalDate.now()
    val locale = currentLocale()
    val focus = sessions.filter { it.mode == "focus" }
    val pomos = focus.count { it.day == today }
    val minutes = focus.filter { it.day == today }.sumOf { it.minutes }
    val dueToday = tasks.filter { it.due == today }
    val habitsDone = habits.count { today in it.log }
    val score = dayScore(pomos, settings.goal, dueToday.count { it.done }, dueToday.size, habitsDone, habits.size)
    val days = focus.mapNotNull { it.day }.toSet()
    val streak = com.jdswe.estudio.domain.streak(days, today)
    val endOfWeek = weekStart(today).plusDays(6)
    val open = tasks.filter { !it.done }
    val dueWeek = open.count { it.due != null && !it.due.isBefore(weekStart(today)) && !it.due.isAfter(endOfWeek) }
    val overdue = open.count { it.due != null && it.due.isBefore(today) }
    val name = settings.name.ifBlank { session?.name.orEmpty() }.substringBefore(" ")

    Column(
        Modifier.verticalScroll(rememberScrollState()).padding(16.dp),
        verticalArrangement = Arrangement.spacedBy(12.dp),
    ) {
        val hour = LocalTime.now().hour
        val greet = stringResource(if (hour < 12) R.string.good_morning else if (hour < 19) R.string.good_afternoon else R.string.good_evening)
        HomeGreeting(
            greeting = if (name.isNotBlank()) "$greet, $name" else greet,
            date = today.dayOfWeek.getDisplayName(TextStyle.FULL, locale).replaceFirstChar { it.uppercase() } + " · " +
                today.dayOfMonth + " " + today.month.getDisplayName(TextStyle.FULL, locale),
        )
        Spacer(Modifier.height(4.dp))
        ProgressCard(score, pomos, settings.goal, dueToday.count { it.done }, dueToday.size, habitsDone, habits.size)
        Row(horizontalArrangement = Arrangement.spacedBy(12.dp)) {
            Tile(Icons.Outlined.TrackChanges, "$pomos/${settings.goal}", stringResource(R.string.focus_today), null, Modifier.weight(1f)) {}
            Tile(Icons.Outlined.AccessTime, "$minutes", stringResource(R.string.minutes_focused), null, Modifier.weight(1f)) {}
        }
        Row(horizontalArrangement = Arrangement.spacedBy(12.dp)) {
            Tile(Icons.Outlined.LocalFireDepartment, "$streak", stringResource(R.string.study_streak), null, Modifier.weight(1f), onOpenHabits)
            Tile(
                Icons.Outlined.Flag, "$dueWeek", stringResource(R.string.due_this_week),
                if (overdue > 0) pluralStringResource(R.plurals.overdue_n, overdue, overdue) else null, Modifier.weight(1f), onOpenTasks,
            )
        }
        Row(horizontalArrangement = Arrangement.spacedBy(12.dp)) {
            QuickCard(Modifier.weight(1f), stringResource(R.string.bit_title), onOpenBit) { Bit(BitMood.Idle, Modifier.size(28.dp)) }
            QuickCard(Modifier.weight(1f), stringResource(R.string.files_title), onOpenFiles) {
                Icon(Icons.Outlined.Folder, null, Modifier.size(24.dp), tint = MaterialTheme.colorScheme.primary)
            }
            QuickCard(Modifier.weight(1f), stringResource(R.string.projects_title), onOpenProjects) {
                Icon(Icons.Outlined.ViewKanban, null, Modifier.size(24.dp), tint = MaterialTheme.colorScheme.primary)
            }
        }
        val now = LocalDateTime.now()
        val dateFormat = DateTimeFormatter.ofLocalizedDate(FormatStyle.SHORT).withLocale(locale)
        val timeFormat = DateTimeFormatter.ofLocalizedTime(FormatStyle.SHORT).withLocale(locale)
        val upcoming = classes.map { it to it.nextStart(now) }.sortedBy { it.second }.take(3)
        AgendaCard(
            stringResource(R.string.next_classes), stringResource(R.string.no_classes),
            upcoming.map { (course, start) -> course.name to (dateFormat.format(start) + " · " + timeFormat.format(start)) },
            onOpenCalendar,
        )
        val deadlines = open.filter { it.due != null }.sortedWith(compareBy({ it.due }, { it.time.ifBlank { "23:59" } }))
        AgendaCard(
            stringResource(R.string.deadlines), stringResource(R.string.no_deadlines),
            deadlines.take(6).map { it.title to listOf(dateFormat.format(it.due), it.time).filter(String::isNotBlank).joinToString(" · ") },
        )
    }
}

@Composable
private fun HomeGreeting(greeting: String, date: String) {
    val colors = MaterialTheme.colorScheme
    val shape = RoundedCornerShape(24.dp)
    Row(
        Modifier.fillMaxWidth()
            .clip(shape)
            .background(Brush.linearGradient(listOf(colors.primaryContainer, colors.surfaceVariant)))
            .border(1.dp, colors.primary.copy(alpha = 0.24f), shape)
            .padding(horizontal = 18.dp, vertical = 17.dp),
        verticalAlignment = Alignment.CenterVertically,
        horizontalArrangement = Arrangement.spacedBy(12.dp),
    ) {
        Column(Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(8.dp)) {
            Text(
                greeting,
                color = colors.onPrimaryContainer,
                fontSize = 24.sp,
                fontWeight = FontWeight.Bold,
                lineHeight = 29.sp,
            )
            Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(7.dp)) {
                Icon(Icons.Outlined.CalendarToday, null, Modifier.size(16.dp), tint = colors.primary)
                Text(date, color = colors.onSurfaceVariant, fontSize = 14.sp)
            }
        }
        Box(
            Modifier.size(64.dp).background(colors.primary.copy(alpha = 0.12f), CircleShape),
            contentAlignment = Alignment.Center,
        ) {
            Bit(BitMood.Idle, Modifier.size(58.dp))
        }
    }
}

@Composable
private fun QuickCard(modifier: Modifier, label: String, onClick: () -> Unit, leading: @Composable () -> Unit) {
    Column(
        modifier.clip20().background(MaterialTheme.colorScheme.surface)
            .border(1.dp, MaterialTheme.colorScheme.outline, RoundedCornerShape(20.dp))
            .clickable(onClick = onClick).padding(vertical = 14.dp),
        horizontalAlignment = Alignment.CenterHorizontally,
        verticalArrangement = Arrangement.spacedBy(6.dp),
    ) {
        leading()
        Text(label, fontSize = 13.sp, fontWeight = FontWeight.Medium, maxLines = 1)
    }
}

@Composable
private fun AgendaCard(title: String, empty: String, rows: List<Pair<String, String>>, onClick: (() -> Unit)? = null) {
    Column(
        Modifier.fillMaxWidth().clip20().background(MaterialTheme.colorScheme.surface)
            .then(if (onClick != null) Modifier.clickable(onClick = onClick) else Modifier)
            .border(1.dp, MaterialTheme.colorScheme.outline, RoundedCornerShape(20.dp)).padding(16.dp),
        verticalArrangement = Arrangement.spacedBy(8.dp),
    ) {
        Text(title, fontWeight = FontWeight.SemiBold, fontSize = 16.sp)
        if (rows.isEmpty()) Text(empty, color = MaterialTheme.colorScheme.onSurfaceVariant)
        rows.forEach { (label, detail) ->
            Column {
                Text(label)
                Text(detail, color = MaterialTheme.colorScheme.onSurfaceVariant, fontSize = 13.sp)
            }
        }
    }
}

@Composable
private fun ProgressCard(score: Int, pomos: Int, goal: Int, tDone: Int, tDue: Int, hDone: Int, hAll: Int) {
    val accent = MaterialTheme.colorScheme.primary
    val track = MaterialTheme.colorScheme.onSurface.copy(alpha = 0.1f)
    val value = MaterialTheme.colorScheme.onSurface
    Column(
        Modifier.fillMaxWidth().clip20()
            .background(Brush.linearGradient(listOf(accent.copy(alpha = 0.22f), MaterialTheme.colorScheme.surface, Color(0x22EE46BC))))
            .border(1.dp, MaterialTheme.colorScheme.outline, RoundedCornerShape(20.dp))
            .padding(18.dp),
    ) {
        Text(stringResource(R.string.todays_progress), fontWeight = FontWeight.SemiBold, fontSize = 15.sp)
        Box(Modifier.fillMaxWidth().padding(top = 12.dp), contentAlignment = Alignment.BottomCenter) {
            Canvas(Modifier.fillMaxWidth(0.8f).aspectRatio(2f)) {
                val stroke = 16.dp.toPx()
                val d = size.width - stroke
                val tl = Offset(stroke / 2, stroke / 2)
                drawArc(track, 180f, 180f, false, tl, Size(d, d), style = Stroke(stroke, cap = StrokeCap.Round))
                drawArc(value, 180f, 180f * score / 100f, false, tl, Size(d, d), style = Stroke(stroke, cap = StrokeCap.Round))
            }
            Column(horizontalAlignment = Alignment.CenterHorizontally) {
                Text(
                    stringResource(if (score >= 80) R.string.mood_great else if (score >= 45) R.string.mood_good else if (score > 0) R.string.mood_going else R.string.mood_start),
                    color = MaterialTheme.colorScheme.onSurfaceVariant, fontSize = 14.sp,
                )
                Text("$score%", fontSize = 40.sp, fontWeight = FontWeight.SemiBold)
            }
        }
        Spacer(Modifier.height(10.dp))
        Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(14.dp, Alignment.CenterHorizontally)) {
            Legend(accent, stringResource(R.string.legend_pomos, pomos, goal))
            if (tDue > 0) Legend(Palette.Blue, stringResource(R.string.legend_tasks, tDone, tDue))
            if (hAll > 0) Legend(Palette.Ok, stringResource(R.string.legend_habits, hDone, hAll))
        }
    }
}

@Composable
private fun Legend(color: Color, text: String) {
    Row(verticalAlignment = Alignment.CenterVertically) {
        Box(Modifier.size(8.dp).background(color, CircleShape))
        Spacer(Modifier.width(6.dp))
        Text(text, fontSize = 13.sp, color = MaterialTheme.colorScheme.onSurfaceVariant)
    }
}

@Composable
private fun Tile(icon: ImageVector, value: String, label: String, foot: String?, modifier: Modifier, onClick: () -> Unit) {
    Column(
        modifier.clip20().background(MaterialTheme.colorScheme.surface)
            .border(1.dp, MaterialTheme.colorScheme.outline, RoundedCornerShape(18.dp))
            .clickable(onClick = onClick).padding(16.dp),
    ) {
        Box(Modifier.size(34.dp).background(MaterialTheme.colorScheme.primaryContainer, RoundedCornerShape(10.dp)), contentAlignment = Alignment.Center) {
            Icon(icon, null, Modifier.size(18.dp), tint = MaterialTheme.colorScheme.primary)
        }
        Spacer(Modifier.height(18.dp))
        Text(value, fontSize = 28.sp, fontWeight = FontWeight.SemiBold)
        Text(label, fontSize = 14.sp, color = MaterialTheme.colorScheme.onSurfaceVariant)
        foot?.let { Text(it, fontSize = 13.sp, color = MaterialTheme.colorScheme.error) }
    }
}

private fun Modifier.clip20() = clip(RoundedCornerShape(20.dp))
