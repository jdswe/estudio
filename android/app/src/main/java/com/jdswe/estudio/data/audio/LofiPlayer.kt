package com.jdswe.estudio.data.audio

import android.content.SharedPreferences
import android.media.AudioAttributes
import android.media.AudioFormat
import android.media.AudioTrack
import androidx.core.content.edit
import com.jdswe.estudio.domain.LofiSynth
import com.jdswe.estudio.domain.LofiTracks
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.Job
import kotlinx.coroutines.SupervisorJob
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.isActive
import kotlinx.coroutines.launch

data class LofiState(val playing: Boolean = false, val track: Int = 0, val rain: Boolean = false) {
    val trackName get() = LofiTracks.all[track].name
}

/**
 * Plays the generative lofi through AudioTrack. The foreground service keeps it
 * alive with the screen off; the UI only sends it play/pause/next.
 */
class LofiPlayer(private val prefs: SharedPreferences) {
    private val _state = MutableStateFlow(
        LofiState(
            track = prefs.getInt("track", 0).mod(LofiTracks.all.size),
            rain = prefs.getBoolean("rain", false),
        ),
    )
    val state: StateFlow<LofiState> = _state

    private val scope = CoroutineScope(SupervisorJob() + Dispatchers.Default)
    private val synth = LofiSynth()
    private var job: Job? = null
    private var output: AudioTrack? = null

    @Synchronized
    fun play() {
        if (_state.value.playing) return
        val s = _state.value
        synth.setTrack(s.track)
        synth.setRain(s.rain)
        val track = AudioTrack.Builder()
            .setAudioAttributes(
                AudioAttributes.Builder()
                    .setUsage(AudioAttributes.USAGE_MEDIA)
                    .setContentType(AudioAttributes.CONTENT_TYPE_MUSIC)
                    .build(),
            )
            .setAudioFormat(
                AudioFormat.Builder()
                    .setEncoding(AudioFormat.ENCODING_PCM_16BIT)
                    .setSampleRate(SAMPLE_RATE)
                    .setChannelMask(AudioFormat.CHANNEL_OUT_MONO)
                    .build(),
            )
            .setBufferSizeInBytes(maxOf(AudioTrack.getMinBufferSize(SAMPLE_RATE, AudioFormat.CHANNEL_OUT_MONO, AudioFormat.ENCODING_PCM_16BIT) * 2, SAMPLE_RATE))
            .setTransferMode(AudioTrack.MODE_STREAM)
            .build()
        if (track.state != AudioTrack.STATE_INITIALIZED) {
            track.release()
            return
        }
        track.play()
        output = track
        job = scope.launch {
            val buffer = ShortArray(SAMPLE_RATE / 4)
            while (isActive) {
                synth.render(buffer)
                if (track.write(buffer, 0, buffer.size) <= 0) break
            }
        }
        _state.value = s.copy(playing = true)
    }

    @Synchronized
    fun pause() {
        job?.cancel(); job = null
        output?.let {
            runCatching { it.pause(); it.flush(); it.stop() }
            it.release()
        }
        output = null
        _state.value = _state.value.copy(playing = false)
    }

    @Synchronized
    fun next() {
        val wasPlaying = _state.value.playing
        if (wasPlaying) pause()
        val track = (_state.value.track + 1) % LofiTracks.all.size
        prefs.edit { putInt("track", track) }
        _state.value = _state.value.copy(track = track)
        if (wasPlaying) play()
    }

    @Synchronized
    fun toggleRain() {
        val rain = !_state.value.rain
        prefs.edit { putBoolean("rain", rain) }
        synth.setRain(rain)
        _state.value = _state.value.copy(rain = rain)
    }

    companion object {
        const val SAMPLE_RATE = 44100
    }
}
