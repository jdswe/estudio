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
    val focusMinutes: Int = 25,
)

/** The pomodoro timer as the screens use it; the data layer runs it with a foreground service. */
interface FocusTimer {
    val state: StateFlow<FocusState>
    fun selectMode(mode: FocusMode)
    fun selectTask(taskId: String)
    fun start(focusMinutes: Int)
    fun pause()
    fun reset()
}

/** Focus uses the synced setting; the breaks are fixed, like on the web. */
fun durationMinutes(mode: FocusMode, focusMinutes: Int): Int = when (mode) {
    FocusMode.Focus -> if (focusMinutes in 1..180) focusMinutes else 25
    FocusMode.ShortBreak -> 5
    FocusMode.LongBreak -> 15
}

/** After every 4 finished focus sessions comes a long break; a break always goes back to focus. */
fun nextMode(mode: FocusMode, finishedFocus: Int): FocusMode = when (mode) {
    FocusMode.Focus -> if (finishedFocus > 0 && finishedFocus % 4 == 0) FocusMode.LongBreak else FocusMode.ShortBreak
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
