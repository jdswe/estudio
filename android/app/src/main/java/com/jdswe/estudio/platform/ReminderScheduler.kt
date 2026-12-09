package com.jdswe.estudio.platform

import android.Manifest
import android.app.AlarmManager
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.content.SharedPreferences
import android.content.pm.PackageManager
import android.os.Build
import androidx.core.app.NotificationCompat
import androidx.core.app.NotificationManagerCompat
import androidx.core.content.ContextCompat
import androidx.core.content.edit
import com.jdswe.estudio.EstudioApp
import com.jdswe.estudio.MainActivity
import com.jdswe.estudio.R
import com.jdswe.estudio.data.Repository
import com.jdswe.estudio.domain.Reminder
import com.jdswe.estudio.domain.ReminderSwitch
import com.jdswe.estudio.domain.planReminders
import java.time.LocalDateTime
import java.time.ZoneId
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.FlowPreview
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.combine
import kotlinx.coroutines.flow.debounce
import kotlinx.coroutines.flow.first
import kotlinx.coroutines.flow.launchIn
import kotlinx.coroutines.flow.onEach
import kotlinx.coroutines.launch
import kotlinx.coroutines.sync.Mutex
import kotlinx.coroutines.sync.withLock

/**
 * Class and deadline reminders when Estudio is closed (#41). Everything happens on the
 * device: one alarm is kept set for the next reminder, recomputed when classes, tasks or
 * settings change, after a reboot and when the clock or time zone changes. No server and
 * no push service are involved, so it also works offline.
 */
class ReminderScheduler(
    private val context: Context,
    private val repo: Repository,
    private val prefs: SharedPreferences,
    private val scope: CoroutineScope,
) : ReminderSwitch {
    private val _enabled = MutableStateFlow(prefs.getBoolean(KEY_ON, false))
    override val enabled: StateFlow<Boolean> = _enabled
    private val mutex = Mutex()

    init {
        createChannel(context)
        @OptIn(FlowPreview::class)
        combine(repo.observe("setting"), repo.observe("class"), repo.observe("event"), repo.observe("task")) { _, _, _, _ -> }
            .debounce(1_000).onEach { run() }.launchIn(scope)
    }

    override fun setEnabled(on: Boolean) {
        prefs.edit { putBoolean(KEY_ON, on) }
        _enabled.value = on
        scope.launch { run() }
    }

    override fun canNotify() = canNotify(context)

    /** Shows what is due now (once each) and sets the alarm for the next one. */
    suspend fun run() = mutex.withLock {
        val alarms = context.getSystemService(AlarmManager::class.java)
        val pending = alarmIntent(context)
        alarms.cancel(pending)
        if (!_enabled.value) return@withLock
        val items = listOf("setting", "class", "event", "task").flatMap { repo.observe(it).first() }
        val now = LocalDateTime.now()
        val plan = planReminders(items, now)
        val shown = shownKeys()
        val due = plan.filter { !it.at.isAfter(now) && it.key !in shown }
        if (due.isNotEmpty() && canNotify(context)) {
            due.forEach { show(it, now) }
            remember(due.map { it.key })
        }
        val next = plan.firstOrNull { it.at.isAfter(now) } ?: return@withLock
        val at = next.at.atZone(ZoneId.systemDefault()).toInstant().toEpochMilli()
        // Inexact but allowed in Doze; Android may deliver it a few minutes late.
        alarms.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, at, pending)
    }

    private fun show(r: Reminder, now: LocalDateTime) {
        val title = if (r.isClass) context.getString(R.string.reminder_class_in, r.minutesLeft(now))
        else context.getString(R.string.reminder_due_soon, r.title)
        val body = if (r.isClass) listOf(r.title, r.detail).filter { it.isNotBlank() }.joinToString(" · ")
        else if (r.detail.isNotBlank()) context.getString(R.string.reminder_due_at, r.detail) else context.getString(R.string.reminder_due_today)
        val open = PendingIntent.getActivity(context, 0, Intent(context, MainActivity::class.java), PendingIntent.FLAG_IMMUTABLE)
        val n = NotificationCompat.Builder(context, CHANNEL)
            .setSmallIcon(R.drawable.ic_reminder)
            .setContentTitle(title)
            .setContentText(body)
            .setCategory(if (r.isClass) NotificationCompat.CATEGORY_EVENT else NotificationCompat.CATEGORY_REMINDER)
            .setPriority(NotificationCompat.PRIORITY_HIGH)
            .setContentIntent(open)
            .setAutoCancel(true)
            .build()
        @Suppress("MissingPermission") // checked by canNotify
        NotificationManagerCompat.from(context).notify(r.key.hashCode(), n)
    }

    // Keys already shown, with when; kept three days so nothing repeats after a reboot.
    private fun shownKeys(): Set<String> = prefs.getStringSet(KEY_SHOWN, emptySet())!!.map { it.substringAfter('|') }.toSet()
    private fun remember(keys: List<String>) {
        val cutoff = System.currentTimeMillis() - 3 * 86_400_000L
        val kept = prefs.getStringSet(KEY_SHOWN, emptySet())!!.filter { (it.substringBefore('|').toLongOrNull() ?: 0) > cutoff }
        prefs.edit { putStringSet(KEY_SHOWN, (kept + keys.map { "${System.currentTimeMillis()}|$it" }).toSet()) }
    }

    companion object {
        const val CHANNEL = "reminders"
        private const val KEY_ON = "enabled"
        private const val KEY_SHOWN = "shown"
        internal const val ACTION = "com.jdswe.estudio.REMINDER"

        fun canNotify(context: Context): Boolean =
            Build.VERSION.SDK_INT < Build.VERSION_CODES.TIRAMISU ||
                ContextCompat.checkSelfPermission(context, Manifest.permission.POST_NOTIFICATIONS) == PackageManager.PERMISSION_GRANTED

        private fun alarmIntent(context: Context): PendingIntent = PendingIntent.getBroadcast(
            context, 41, Intent(context, ReminderReceiver::class.java).setAction(ACTION),
            PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT,
        )

        private fun createChannel(context: Context) {
            context.getSystemService(NotificationManager::class.java).createNotificationChannel(
                NotificationChannel(CHANNEL, context.getString(R.string.reminder_channel), NotificationManager.IMPORTANCE_HIGH).apply {
                    description = context.getString(R.string.reminder_channel_description)
                },
            )
        }
    }
}

/** Wakes for the reminder alarm, after a reboot and when the clock or time zone changes. */
class ReminderReceiver : BroadcastReceiver() {
    private companion object {
        val ACTIONS = setOf(
            ReminderScheduler.ACTION, Intent.ACTION_BOOT_COMPLETED, Intent.ACTION_TIME_CHANGED,
            Intent.ACTION_TIMEZONE_CHANGED, Intent.ACTION_MY_PACKAGE_REPLACED,
        )
    }

    override fun onReceive(context: Context, intent: Intent) {
        // Only the alarm and the system events below; anything else is ignored.
        if (intent.action !in ACTIONS) return
        val app = context.applicationContext as EstudioApp
        val done = goAsync()
        app.container.scope.launch {
            try { app.container.reminders.run() } finally { done.finish() }
        }
    }
}
