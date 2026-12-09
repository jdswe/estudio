package com.jdswe.estudio.platform

import android.content.Context
import android.content.Intent
import androidx.core.content.ContextCompat
import com.jdswe.estudio.data.audio.LofiPlayer
import com.jdswe.estudio.data.audio.LofiState
import com.jdswe.estudio.domain.MusicControls
import com.jdswe.estudio.domain.MusicState
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.flow.SharingStarted
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.map
import kotlinx.coroutines.flow.stateIn

/** The lofi player seen through [MusicControls]; every command goes through [LofiService] so it keeps playing. */
class LofiControls(private val context: Context, player: LofiPlayer, scope: CoroutineScope) : MusicControls {
    private fun musicState(p: LofiState) = MusicState(p.playing, p.trackName, p.rain)

    override val state: StateFlow<MusicState> =
        player.state.map { musicState(it) }.stateIn(scope, SharingStarted.Eagerly, musicState(player.state.value))

    override fun toggle() = if (state.value.playing) send(LofiService.ACTION_PAUSE) else send(null, foreground = true)
    override fun next() = send(LofiService.ACTION_NEXT)
    override fun toggleRain() = send(LofiService.ACTION_RAIN)

    /** Starting playback needs a foreground service; the rest goes to the running one. */
    private fun send(action: String?, foreground: Boolean = false) {
        val i = Intent(context, LofiService::class.java).setAction(action)
        if (foreground) ContextCompat.startForegroundService(context, i) else context.startService(i)
    }
}
