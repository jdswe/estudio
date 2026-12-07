package com.jdswe.estudio.data

import android.Manifest
import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import android.content.SharedPreferences
import android.content.pm.PackageManager
import android.os.Build
import androidx.core.app.NotificationCompat
import androidx.core.app.NotificationManagerCompat
import androidx.core.content.ContextCompat
import androidx.core.content.edit
import com.jdswe.estudio.FocusService
import com.jdswe.estudio.MainActivity
import com.jdswe.estudio.NotificationStyleColors
import com.jdswe.estudio.R
import com.jdswe.estudio.domain.FocusMode
import com.jdswe.estudio.domain.durationMinutes
import com.jdswe.estudio.domain.nextMode
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Job
import kotlinx.coroutines.delay
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.isActive
import kotlinx.coroutines.launch
import kotlinx.serialization.json.buildJsonObject
import kotlinx.serialization.json.put
import java.time.Instant
import java.time.LocalDate

/** What the timer screen shows. When [running], [remainingMs] counts down. */
data class FocusState(
    val mode: FocusMode = FocusMode.Focus,
    val running: Boolean = false,
    val remainingMs: Long = 0,
    val totalMs: Long = 0,
    val taskId: String = "",
    val focusMinutes: Int = 25,
)

/**
 * One pomodoro timer for the whole process: the screens only read it, and the
 * foreground service keeps it alive with the screen off. The running state is
 * saved so it survives the process being killed.
 */
class FocusController(
    private val context: Context,
    private val repo: Repository,
    private val prefs: SharedPreferences,
    private val scope: CoroutineScope,
) {
    private var endAt: Long = prefs.getLong("endAt", 0)
    private val _state = MutableStateFlow(load())
    val state: StateFlow<FocusState> = _state
    private var ticker: Job? = null

    init {
        if (_state.value.running) {
            if (endAt - System.currentTimeMillis() <= 0) complete() else startTicker()
        }
    }

    fun selectMode(mode: FocusMode) {
        val s = _state.value
        if (s.running || s.mode == mode) return
        save(s.copy(mode = mode, remainingMs = 0, totalMs = 0))
    }

    fun selectTask(taskId: String) {
        val s = _state.value
        if (!s.running) save(s.copy(taskId = taskId))
    }

    /** Starts the selected mode, or resumes a paused one. */
    fun start(focusMinutes: Int) {
        val s = _state.value
        if (s.running) return
        val remaining = if (s.remainingMs > 0) s.remainingMs else durationMinutes(s.mode, focusMinutes) * 60_000L
        endAt = System.currentTimeMillis() + remaining
        save(s.copy(running = true, remainingMs = remaining, totalMs = if (s.totalMs > 0) s.totalMs else remaining, focusMinutes = focusMinutes))
        startTicker()
        startService()
    }

    fun pause() {
        val s = _state.value
        if (!s.running) return
        stopTicker()
        save(s.copy(running = false, remainingMs = maxOf(0, endAt - System.currentTimeMillis())))
        stopService()
    }

    fun reset() {
        stopTicker()
        endAt = 0
        save(_state.value.copy(running = false, remainingMs = 0, totalMs = 0))
        stopService()
    }

    private fun startTicker() {
        stopTicker()
        ticker = scope.launch {
            while (isActive) {
                val left = endAt - System.currentTimeMillis()
                if (left <= 0) { complete(); break }
                _state.value = _state.value.copy(remainingMs = left)
                delay(500)
            }
        }
    }

    private fun stopTicker() {
        ticker?.cancel(); ticker = null
    }

    /** The countdown reached zero: save the session and move to the next mode. */
    private fun complete() {
        stopTicker()
        val s = _state.value
        val minutes = (s.totalMs / 60_000).toInt().coerceAtLeast(1)
        if (s.mode == FocusMode.Focus && s.totalMs > 0) {
            val finished = prefs.getInt("finishedFocus", 0) + 1
            prefs.edit { putInt("finishedFocus", finished) }
            val taskId = s.taskId
            scope.launch {
                val task = taskId.takeIf { it.isNotBlank() }?.let { repo.get(it) }
                val taskSubject = task?.data?.get("subject")?.toString()?.trim('"').orEmpty()
                repo.put("session", buildJsonObject {
                    put("day", LocalDate.now().toString())
                    put("at", Instant.now().toString())
                    put("minutes", minutes)
                    put("mode", "focus")
                    put("taskId", taskId)
                    put("subject", taskSubject)
                })
                repo.sync()
            }
        }
        val next = nextMode(s.mode, prefs.getInt("finishedFocus", 0))
        endAt = 0
        save(s.copy(mode = next, running = false, remainingMs = 0, totalMs = 0))
        stopService()
        notifyFinished(s.mode, next)
    }

    private fun notifyFinished(finished: FocusMode, next: FocusMode) {
        if (Build.VERSION.SDK_INT >= 33 &&
            ContextCompat.checkSelfPermission(context, Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED
        ) return
        val text = context.getString(
            when {
                finished != FocusMode.Focus -> R.string.focus_break_done
                next == FocusMode.LongBreak -> R.string.focus_done_long
                else -> R.string.focus_done
            },
        )
        val open = PendingIntent.getActivity(
            context, 0, Intent(context, MainActivity::class.java), PendingIntent.FLAG_IMMUTABLE,
        )
        val n = NotificationCompat.Builder(context, FocusService.COMPLETION_CHANNEL)
            .setSmallIcon(R.drawable.ic_focus_done)
            .setContentTitle(context.getString(R.string.focus_done_title))
            .setContentText(text)
            .setContentIntent(open)
            .setCategory(NotificationCompat.CATEGORY_EVENT)
            .setColor(NotificationStyleColors.COMPLETE)
            .setVisibility(NotificationCompat.VISIBILITY_PUBLIC)
            .setStyle(NotificationCompat.BigTextStyle().bigText(text))
            .setAutoCancel(true)
            .setOnlyAlertOnce(true)
            .build()
        NotificationManagerCompat.from(context).notify(2, n)
    }

    private fun startService() {
        ContextCompat.startForegroundService(context, Intent(context, FocusService::class.java))
    }

    private fun stopService() {
        context.stopService(Intent(context, FocusService::class.java))
    }

    private fun load(): FocusState {
        val mode = FocusMode.entries.firstOrNull { it.name == prefs.getString("mode", null) } ?: FocusMode.Focus
        val running = prefs.getBoolean("running", false)
        return FocusState(
            mode = mode,
            running = running,
            remainingMs = if (running) maxOf(0, endAt - System.currentTimeMillis()) else prefs.getLong("remaining", 0),
            totalMs = prefs.getLong("total", 0),
            taskId = prefs.getString("taskId", null).orEmpty(),
            focusMinutes = prefs.getInt("focusMinutes", 25),
        )
    }

    private fun save(s: FocusState) {
        prefs.edit {
            putString("mode", s.mode.name)
            putBoolean("running", s.running)
            putLong("endAt", endAt)
            putLong("remaining", s.remainingMs)
            putLong("total", s.totalMs)
            putString("taskId", s.taskId)
            putInt("focusMinutes", s.focusMinutes)
        }
        _state.value = s
    }
}
