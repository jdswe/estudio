package com.jdswe.estudio.platform

import android.Manifest
import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.app.Service
import android.content.Intent
import android.content.pm.PackageManager
import android.content.pm.ServiceInfo
import android.graphics.Bitmap
import android.graphics.Canvas
import android.graphics.drawable.Icon
import android.media.MediaMetadata
import android.media.session.MediaSession
import android.media.session.PlaybackState
import android.os.Build
import android.os.IBinder
import androidx.core.app.NotificationManagerCompat
import androidx.core.content.ContextCompat
import androidx.core.graphics.createBitmap
import com.jdswe.estudio.EstudioApp
import com.jdswe.estudio.MainActivity
import com.jdswe.estudio.R
import com.jdswe.estudio.data.audio.LofiPlayer

/** Keeps the lofi playing with the screen off; the controls live here and in Focus. */
class LofiService : Service() {
    private val player get() = (application as EstudioApp).container.lofi
    private val mediaArtwork by lazy {
        createBitmap(256, 256, Bitmap.Config.ARGB_8888).also { bitmap ->
            ContextCompat.getDrawable(this, R.drawable.ic_lofi_art)?.run {
                setBounds(0, 0, bitmap.width, bitmap.height)
                draw(Canvas(bitmap))
            }
        }
    }
    private var mediaSession: MediaSession? = null

    override fun onBind(intent: Intent?): IBinder? = null

    override fun onCreate() {
        super.onCreate()
        mediaSession = MediaSession(this, "Estudio lofi").apply {
            setCallback(object : MediaSession.Callback() {
                override fun onPlay() = dispatch(ACTION_PLAY)
                override fun onPause() = dispatch(ACTION_PAUSE)
                override fun onSkipToNext() = dispatch(ACTION_NEXT)
                override fun onStop() = stopPlayback()
            })
        }
    }

    override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
        val action = intent?.action
        if (action == ACTION_STOP) {
            stopPlayback()
            return START_NOT_STICKY
        }
        dispatch(action)
        return if (player.state.value.playing) START_STICKY else START_NOT_STICKY
    }

    override fun onDestroy() {
        player.pause()
        mediaSession?.run {
            isActive = false
            release()
        }
        mediaSession = null
        NotificationManagerCompat.from(this).cancel(ID)
        super.onDestroy()
    }

    private fun dispatch(action: String?) {
        when (action) {
            ACTION_PAUSE -> player.pause()
            ACTION_NEXT -> player.next()
            ACTION_RAIN -> player.toggleRain()
            ACTION_PLAY, null -> if (!player.state.value.playing) player.play()
        }
        updatePlaybackState()
        val notification = buildNotification()
        if (player.state.value.playing) {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
                startForeground(ID, notification, ServiceInfo.FOREGROUND_SERVICE_TYPE_MEDIA_PLAYBACK)
            } else {
                startForeground(ID, notification)
            }
        } else {
            stopForeground(STOP_FOREGROUND_DETACH)
            if (Build.VERSION.SDK_INT < Build.VERSION_CODES.TIRAMISU ||
                ContextCompat.checkSelfPermission(this, Manifest.permission.POST_NOTIFICATIONS) == PackageManager.PERMISSION_GRANTED
            ) {
                NotificationManagerCompat.from(this).notify(ID, notification)
            }
        }
    }

    private fun stopPlayback() {
        player.pause()
        mediaSession?.isActive = false
        stopForeground(STOP_FOREGROUND_REMOVE)
        NotificationManagerCompat.from(this).cancel(ID)
        stopSelf()
    }

    private fun updatePlaybackState() {
        val state = player.state.value
        mediaSession?.apply {
            setMetadata(
                MediaMetadata.Builder()
                    .putString(MediaMetadata.METADATA_KEY_TITLE, state.trackName)
                    .putString(MediaMetadata.METADATA_KEY_ARTIST, getString(R.string.app_name))
                    .putBitmap(MediaMetadata.METADATA_KEY_ALBUM_ART, mediaArtwork)
                    .putBitmap(MediaMetadata.METADATA_KEY_ART, mediaArtwork)
                    .build(),
            )
            setPlaybackState(
                PlaybackState.Builder()
                    .setState(
                        if (state.playing) PlaybackState.STATE_PLAYING else PlaybackState.STATE_PAUSED,
                        PlaybackState.PLAYBACK_POSITION_UNKNOWN,
                        if (state.playing) 1f else 0f,
                    )
                    .setActions(
                        PlaybackState.ACTION_PLAY or PlaybackState.ACTION_PAUSE or
                            PlaybackState.ACTION_SKIP_TO_NEXT or PlaybackState.ACTION_STOP,
                    )
                    .build(),
            )
            isActive = true
        }
    }

    private fun buildNotification(): Notification {
        val s = player.state.value
        fun pendingAction(action: String): PendingIntent {
            val i = Intent(this, LofiService::class.java).setAction(action)
            return if (action == ACTION_PLAY) {
                PendingIntent.getForegroundService(this, action.hashCode(), i, PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE)
            } else {
                PendingIntent.getService(this, action.hashCode(), i, PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE)
            }
        }
        fun action(action: String, icon: Int, label: Int) =
            Notification.Action.Builder(Icon.createWithResource(this, icon), getString(label), pendingAction(action)).build()
        val style = Notification.MediaStyle().setShowActionsInCompactView(0, 1)
        mediaSession?.sessionToken?.let(style::setMediaSession)
        val open = PendingIntent.getActivity(
            this,
            0,
            Intent(this, MainActivity::class.java).addFlags(Intent.FLAG_ACTIVITY_CLEAR_TOP or Intent.FLAG_ACTIVITY_SINGLE_TOP),
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE,
        )
        return Notification.Builder(this, CHANNEL)
            .setSmallIcon(R.drawable.ic_music)
            .setContentTitle(s.trackName)
            .setContentText(getString(if (s.playing) R.string.lofi_playing else R.string.lofi_paused))
            .setContentIntent(open)
            .setDeleteIntent(pendingAction(ACTION_STOP))
            .setCategory(Notification.CATEGORY_TRANSPORT)
            .setColor(NotificationStyleColors.ACCENT)
            .setVisibility(Notification.VISIBILITY_PUBLIC)
            .setStyle(style)
            .setOngoing(s.playing)
            .setOnlyAlertOnce(true)
            .setShowWhen(false)
            .addAction(action(if (s.playing) ACTION_PAUSE else ACTION_PLAY, if (s.playing) android.R.drawable.ic_media_pause else android.R.drawable.ic_media_play, if (s.playing) R.string.focus_pause else R.string.lofi_play))
            .addAction(action(ACTION_NEXT, android.R.drawable.ic_media_next, R.string.lofi_next))
            .addAction(action(ACTION_STOP, android.R.drawable.ic_menu_close_clear_cancel, R.string.lofi_stop))
            .build()
    }

    companion object {
        const val CHANNEL = "lofi"
        private const val ID = 3
        const val ACTION_PLAY = "com.jdswe.estudio.LOFI_PLAY"
        const val ACTION_PAUSE = "com.jdswe.estudio.LOFI_PAUSE"
        const val ACTION_NEXT = "com.jdswe.estudio.LOFI_NEXT"
        const val ACTION_RAIN = "com.jdswe.estudio.LOFI_RAIN"
        const val ACTION_STOP = "com.jdswe.estudio.LOFI_STOP"

        fun ensureChannel(context: android.content.Context) {
            val manager = context.getSystemService(NotificationManager::class.java) ?: return
            manager.createNotificationChannel(
                NotificationChannel(CHANNEL, context.getString(R.string.lofi_title), NotificationManager.IMPORTANCE_LOW).apply {
                    description = context.getString(R.string.lofi_channel_description)
                },
            )
        }
    }
}
