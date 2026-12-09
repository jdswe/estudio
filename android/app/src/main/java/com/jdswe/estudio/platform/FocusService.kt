package com.jdswe.estudio.platform

import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.app.Service
import android.content.Context
import android.content.Intent
import android.os.IBinder
import androidx.core.app.NotificationCompat
import com.jdswe.estudio.EstudioApp
import com.jdswe.estudio.MainActivity
import com.jdswe.estudio.R
import com.jdswe.estudio.domain.FocusMode
import com.jdswe.estudio.domain.clockText

/**
 * Keeps the pomodoro countdown alive with the screen off, showing the remaining
 * time in an ongoing notification. The timer itself lives in FocusController.
 */
class FocusService : Service() {
    override fun onBind(intent: Intent?): IBinder? = null

    override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
        startForeground(ID, build())
        return START_STICKY
    }

    private fun build(): Notification {
        val s = (application as EstudioApp).container.focus.state.value
        val title = getString(if (s.mode == FocusMode.Focus) R.string.focus_running else R.string.focus_break_running)
        val open = PendingIntent.getActivity(
            this, 0, Intent(this, MainActivity::class.java), PendingIntent.FLAG_IMMUTABLE,
        )
        return NotificationCompat.Builder(this, CHANNEL)
            .setSmallIcon(R.drawable.ic_focus)
            .setContentTitle(title)
            .setContentText(clockText(s.remainingMs))
            .setContentIntent(open)
            .setCategory(Notification.CATEGORY_PROGRESS)
            .setColor(NotificationStyleColors.ACCENT)
            .setVisibility(NotificationCompat.VISIBILITY_PUBLIC)
            .setRequestPromotedOngoing(true)
            .setOngoing(true)
            .setOnlyAlertOnce(true)
            .setSilent(true)
            .setUsesChronometer(true)
            .setChronometerCountDown(true)
            .setWhen(System.currentTimeMillis() + s.remainingMs)
            .build()
    }

    companion object {
        const val CHANNEL = "focus"
        const val COMPLETION_CHANNEL = "focus-completion"
        private const val ID = 1

        /** Called once at app start; creating it again is harmless. */
        fun ensureChannel(context: Context) {
            val manager = context.getSystemService(NotificationManager::class.java) ?: return
            manager.createNotificationChannel(
                NotificationChannel(CHANNEL, context.getString(R.string.focus_channel), NotificationManager.IMPORTANCE_LOW).apply {
                    description = context.getString(R.string.focus_channel_description)
                },
            )
            manager.createNotificationChannel(
                NotificationChannel(
                    COMPLETION_CHANNEL,
                    context.getString(R.string.focus_done_channel),
                    NotificationManager.IMPORTANCE_DEFAULT,
                ).apply {
                    description = context.getString(R.string.focus_done_channel_description)
                },
            )
        }
    }
}
