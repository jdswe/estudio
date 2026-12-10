package com.jdswe.estudio.domain

import kotlinx.serialization.json.JsonObject
import kotlinx.serialization.json.JsonPrimitive
import kotlinx.serialization.json.booleanOrNull
import kotlinx.serialization.json.contentOrNull
import kotlinx.serialization.json.intOrNull
import kotlinx.serialization.json.jsonObject
import kotlinx.serialization.json.jsonPrimitive
import java.time.DayOfWeek
import java.time.LocalDate
import java.time.LocalDateTime
import java.time.LocalTime
import java.time.temporal.TemporalAdjusters

// Field names match the web app (see docs/ARCHITECTURE.md), so both clients read the same items.

data class Task(
    val id: String,
    val title: String,
    val subject: String,
    val due: LocalDate?,
    val time: String,
    /** 1 low, 2 medium, 3 high. */
    val prio: Int,
    val notes: String,
    val done: Boolean,
    val project: String = "",
)

/** A project board: a name, a description and the tasks that point to its id. */
data class Project(val id: String, val name: String, val desc: String, val color: String)

data class Habit(val id: String, val name: String, val icon: String, val order: Int, val log: Set<LocalDate>)

data class FocusSession(val day: LocalDate?, val minutes: Int, val mode: String)

data class Settings(
    val name: String = "",
    val goal: Int = 8,
    val focus: Int = 25,
    val short: Int = 5,
    val long: Int = 15,
    val longEvery: Int = 4,
    val dayFrom: Int = 7,
    val dayTo: Int = 23,
    val profileBackground: String = "aurora",
    /** Unique name for this account, mirrored from public.profiles (#17). */
    val username: String = "",
    /** "<user id>/<space>.webp#<version>" of the private photo, or blank. */
    val avatar: String = "",
)

/** A one-off calendar block, like the web's "event" items. */
/** A folder in the library tree (`folder` items, parent is another folder id or ""). */
data class Folder(val id: String, val name: String, val parent: String)

/** A note, board, diagram or notebook: anything the library shows. */
data class Note(
    val id: String,
    val kind: String,
    val title: String,
    val body: String,
    val folder: String,
    val updatedAt: String,
    /** Excalidraw scene JSON for boards. */
    val scene: String = "",
    val type: String = "",
    val paper: String = "lined",
)

fun Item.toFolder() = Folder(id, data.str("name"), data.str("parent"))

fun Item.toNote() = Note(
    id,
    kind,
    data.str("title"),
    data.str("body").ifEmpty {
        data.str("code").ifEmpty { if (kind == "notebook") data["pages"]?.toString().orEmpty() else "" }
    },
    data.str("folder"),
    updatedAt,
    data.str("scene"),
    data.str("type"),
    data.str("paper").ifEmpty { "lined" },
)

/** "Semestre 5 / Bases de datos" for the breadcrumbs. */
fun folderPath(id: String, folders: List<Folder>): List<Folder> {
    val out = mutableListOf<Folder>()
    var cur = folders.firstOrNull { it.id == id }
    var guard = 0
    while (cur != null && guard++ < 20) {
        out.add(0, cur)
        cur = folders.firstOrNull { it.id == cur.parent }
    }
    return out
}

data class CalendarEvent(
    val id: String,
    val date: LocalDate?,
    val title: String,
    val start: LocalTime?,
    val end: LocalTime?,
    val type: String,
    val notes: String,
)

const val SETTINGS_ID = "00000000-0000-4000-8000-000000000001"

internal fun JsonObject.str(k: String) = this[k]?.let { (it as? JsonPrimitive)?.contentOrNull }.orEmpty()
internal fun JsonObject.int(k: String, def: Int) = (this[k] as? JsonPrimitive)?.intOrNull ?: (this[k] as? JsonPrimitive)?.contentOrNull?.toDoubleOrNull()?.toInt() ?: def
internal fun JsonObject.bool(k: String) = (this[k] as? JsonPrimitive)?.booleanOrNull ?: false
private fun day(s: String): LocalDate? = runCatching { LocalDate.parse(s) }.getOrNull()

fun Item.toTask() = Task(
    id, data.str("title"), data.str("subject"), day(data.str("due")), data.str("time"),
    data.int("prio", 2), data.str("notes"), data.bool("done"), data.str("project"),
)

fun Item.toProject() = Project(id, data.str("name"), data.str("desc"), data.str("color"))

data class WeeklyClass(val name: String, val weekday: DayOfWeek, val start: LocalTime, val end: LocalTime? = null, val room: String = "") {
    fun nextStart(now: LocalDateTime): LocalDateTime {
        val date = now.toLocalDate().with(TemporalAdjusters.nextOrSame(weekday))
        val candidate = date.atTime(start)
        return if (candidate.isBefore(now)) candidate.plusWeeks(1) else candidate
    }
}

fun Item.toWeeklyClass(): WeeklyClass? {
    val name = data.str("name")
    val weekday = data.int("day", -1)
    if (name.isBlank() || weekday !in 0..6) return null
    val start = runCatching { LocalTime.parse(data.str("start")) }.getOrNull() ?: return null
    val end = runCatching { LocalTime.parse(data.str("end")) }.getOrNull()
    return WeeklyClass(name, DayOfWeek.of(if (weekday == 0) 7 else weekday), start, end, data.str("room"))
}

fun Item.toEvent() = CalendarEvent(
    id, day(data.str("date")), data.str("title"),
    runCatching { LocalTime.parse(data.str("start")) }.getOrNull(),
    runCatching { LocalTime.parse(data.str("end")) }.getOrNull(),
    data.str("type"), data.str("notes"),
)

fun Item.toHabit(): Habit {
    val log = runCatching { data["log"]?.jsonObject }.getOrNull()
        ?.filter { (it.value as? JsonPrimitive)?.booleanOrNull == true }
        ?.keys?.mapNotNull { day(it) }?.toSet().orEmpty()
    return Habit(id, data.str("name"), data.str("icon"), data.int("order", 0), log)
}

fun Item.toSession() = FocusSession(day(data.str("day")), data.int("minutes", 0), data.str("mode"))

fun Item?.toSettings(): Settings = this?.let {
    Settings(
        name = data.str("name"),
        goal = data.int("goal", 8),
        focus = data.int("focus", 25),
        short = data.int("short", 5),
        long = data.int("long", 15),
        longEvery = data.int("longEvery", 4),
        dayFrom = data.int("dayFrom", 7),
        dayTo = data.int("dayTo", 23),
        profileBackground = data.str("profileBackground").ifBlank { "aurora" },
        username = data.str("username"),
        avatar = data.str("avatar"),
    )
} ?: Settings()

// ---------- rules shared with the web ----------

fun weekStart(d: LocalDate): LocalDate = d.with(TemporalAdjusters.previousOrSame(DayOfWeek.MONDAY))

enum class TaskGroup { Overdue, Today, ThisWeek, Later, NoDate }

fun group(t: Task, today: LocalDate): TaskGroup {
    val due = t.due ?: return TaskGroup.NoDate
    val endOfWeek = weekStart(today).plusDays(6)
    return when {
        due.isBefore(today) -> TaskGroup.Overdue
        due == today -> TaskGroup.Today
        !due.isAfter(endOfWeek) -> TaskGroup.ThisWeek
        else -> TaskGroup.Later
    }
}

/** Consecutive days ending today (or yesterday, if today is not checked yet). */
fun streak(days: Set<LocalDate>, today: LocalDate): Int {
    var d = if (today in days) today else today.minusDays(1)
    var n = 0
    while (d in days) { n++; d = d.minusDays(1) }
    return n
}

/** Average of the day's parts (pomodoro goal, tasks due today, habits), like the web gauge. */
fun dayScore(pomos: Int, goal: Int, tasksDone: Int, tasksDue: Int, habitsDone: Int, habits: Int): Int {
    val parts = mutableListOf(minOf(1.0, pomos.toDouble() / maxOf(1, goal)))
    if (tasksDue > 0) parts += tasksDone.toDouble() / tasksDue
    if (habits > 0) parts += habitsDone.toDouble() / habits
    return Math.round(parts.average() * 100).toInt()
}
