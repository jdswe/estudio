package com.jdswe.estudio.domain

import kotlinx.coroutines.flow.StateFlow

enum class FocusMode { Focus, ShortBreak, LongBreak }

/** What the timer screen shows. When [running], [remainingMs] counts down. */
data class FocusState(
    val mode: FocusMode = FocusMode.Focus,
    val running: Boolean = false,
    val remainingMs: Long = 0,
    val totalMs: Long = 0,
    val taskId: String = "",
    /** Long break every this many finished focus sessions, from the plan the timer was started with. */
    val longEvery: Int = 4,
)

/** The pomodoro timer as the screens use it; the data layer runs it with a foreground service. */
interface FocusTimer {
    val state: StateFlow<FocusState>
    fun selectMode(mode: FocusMode)
    fun selectTask(taskId: String)
    fun start(plan: FocusPlan)
    fun pause()
    fun reset()
}

/**
 * The pomodoro lengths from the synced settings, the same ones the web uses (#12). Out-of-range values
 * (an old or hand-edited setting) fall back to the web defaults.
 */
data class FocusPlan(val focus: Int = 25, val short: Int = 5, val long: Int = 15, val longEvery: Int = 4) {
    fun valid() = FocusPlan(
        focus = focus.takeIf { it in 1..180 } ?: 25,
        short = short.takeIf { it in 1..60 } ?: 5,
        long = long.takeIf { it in 1..120 } ?: 15,
        longEvery = longEvery.takeIf { it in 1..12 } ?: 4,
    )
}

fun Settings.focusPlan() = FocusPlan(focus, short, long, longEvery).valid()

fun durationMinutes(mode: FocusMode, plan: FocusPlan): Int = plan.valid().let {
    when (mode) {
        FocusMode.Focus -> it.focus
        FocusMode.ShortBreak -> it.short
        FocusMode.LongBreak -> it.long
    }
}

/** After every [longEvery] finished focus sessions comes a long break; a break always goes back to focus. */
fun nextMode(mode: FocusMode, finishedFocus: Int, longEvery: Int = 4): FocusMode = when (mode) {
    FocusMode.Focus -> if (finishedFocus > 0 && finishedFocus % longEvery.coerceIn(1, 12) == 0) FocusMode.LongBreak else FocusMode.ShortBreak
    FocusMode.ShortBreak, FocusMode.LongBreak -> FocusMode.Focus
}

/** mm:ss, rounded up so it shows 25:00 at the start and 00:00 only when finished. */
fun clockText(ms: Long): String {
    val seconds = (maxOf(0L, ms) + 999) / 1000
    return "%02d:%02d".format(seconds / 60, seconds % 60)
}

/** 0 at the start, 1 when finished, for the progress ring. */
fun progress(remainingMs: Long, totalMs: Long): Float =
    if (totalMs <= 0) 0f else (1f - remainingMs.toFloat() / totalMs).coerceIn(0f, 1f)
