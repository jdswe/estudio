package com.jdswe.estudio

import android.app.Notification
import android.app.PendingIntent
import android.app.Service
import android.content.Intent
import android.os.IBinder
import androidx.core.app.NotificationCompat
import com.jdswe.estudio.data.audio.LofiPlayer

/** Keeps the lofi playing with the screen off; the controls live here and in Focus. */
class LofiService : Service() {
    private val player get() = (application as EstudioApp).container.lofi

    override fun onBind(intent: Intent?): IBinder? = null

    override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
        when (intent?.action) {
            ACTION_PAUSE -> player.pause()
            ACTION_NEXT -> player.next()
            ACTION_RAIN -> player.toggleRain()
            ACTION_STOP -> {
                player.pause()
                stopForeground(STOP_FOREGROUND_REMOVE)
                stopSelf()
                return START_NOT_STICKY
            }
            else -> if (!player.state.value.playing) player.play()
        }
        if (!player.state.value.playing) {
            stopForeground(STOP_FOREGROUND_REMOVE)
            stopSelf()
            return START_NOT_STICKY
        }
        startForeground(ID, build())
        return START_STICKY
    }

    override fun onDestroy() {
        player.pause()
        super.onDestroy()
    }

    private fun build(): Notification {
        val s = player.state.value
        fun action(action: String, icon: Int, label: Int): NotificationCompat.Action {
            val i = Intent(this, LofiService::class.java).setAction(action)
            return NotificationCompat.Action(icon, getString(label), PendingIntent.getService(this, action.hashCode(), i, PendingIntent.FLAG_IMMUTABLE))
        }
        val open = PendingIntent.getActivity(this, 0, Intent(this, MainActivity::class.java), PendingIntent.FLAG_IMMUTABLE)
        return NotificationCompat.Builder(this, CHANNEL)
            .setSmallIcon(R.drawable.ic_music)
            .setContentTitle(getString(R.string.lofi_title))
            .setContentText(s.trackName)
            .setContentIntent(open)
            .setOngoing(true)
            .setOnlyAlertOnce(true)
            .setSilent(true)
            .addAction(action(ACTION_PAUSE, android.R.drawable.ic_media_pause, R.string.focus_pause))
            .addAction(action(ACTION_NEXT, android.R.drawable.ic_media_next, R.string.lofi_next))
            .addAction(action(ACTION_STOP, android.R.drawable.ic_menu_close_clear_cancel, R.string.lofi_stop))
            .build()
    }

    companion object {
        const val CHANNEL = "lofi"
        const val ACTION_PAUSE = "com.jdswe.estudio.LOFI_PAUSE"
        const val ACTION_NEXT = "com.jdswe.estudio.LOFI_NEXT"
        const val ACTION_RAIN = "com.jdswe.estudio.LOFI_RAIN"
        const val ACTION_STOP = "com.jdswe.estudio.LOFI_STOP"
        private const val ID = 3

        fun ensureChannel(context: android.content.Context) {
            val manager = context.getSystemService(android.app.NotificationManager::class.java) ?: return
            manager.createNotificationChannel(
                android.app.NotificationChannel(CHANNEL, context.getString(R.string.lofi_title), android.app.NotificationManager.IMPORTANCE_LOW),
            )
        }
    }
}
