package com.jdswe.estudio.data.audio

import android.content.SharedPreferences
import android.media.AudioAttributes
import android.media.AudioFormat
import android.media.AudioTrack
import android.os.Process
import androidx.core.content.edit
import com.jdswe.estudio.domain.LofiSynth
import com.jdswe.estudio.domain.LofiTracks
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow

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

    private val synth = LofiSynth()
    private var output: AudioTrack? = null
    private var renderer: Thread? = null

    /** Read by the render thread; false asks it to fade out and finish. */
    @Volatile private var running = false

    @Synchronized
    fun play() {
        if (_state.value.playing) return
        val s = _state.value
        // No render thread is alive here, so the synth can be configured safely.
        synth.setTrack(s.track)
        synth.setRain(s.rain)
        val minBuffer = AudioTrack.getMinBufferSize(SAMPLE_RATE, AudioFormat.CHANNEL_OUT_MONO, AudioFormat.ENCODING_PCM_16BIT)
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
            // Several chunks of headroom so a busy CPU (screen off, other apps) does not starve the output.
            .setBufferSizeInBytes(maxOf(minBuffer * 4, CHUNK * 2 * 4))
            .setTransferMode(AudioTrack.MODE_STREAM)
            .build()
        if (track.state != AudioTrack.STATE_INITIALIZED) {
            track.release()
            return
        }
        output = track
        running = true
        // A dedicated thread at audio priority: the shared coroutine pool can be starved and stutter.
        renderer = Thread({ renderLoop(track) }, "lofi-render").apply { start() }
        track.play()
        _state.value = s.copy(playing = true)
    }

    private fun renderLoop(track: AudioTrack) {
        Process.setThreadPriority(Process.THREAD_PRIORITY_AUDIO)
        val buffer = ShortArray(CHUNK)
        var first = true
        while (running) {
            synth.render(buffer)
            // Ramp the first chunk in so starting never pops.
            if (first) { LofiSynth.fade(buffer, fadeIn = true); first = false }
            if (track.write(buffer, 0, buffer.size) < 0) return
        }
        // Finish with a short fade out instead of cutting the waveform mid-cycle.
        synth.render(buffer)
        LofiSynth.fade(buffer, fadeIn = false)
        track.write(buffer, 0, buffer.size)
    }

    @Synchronized
    fun pause() {
        running = false
        // Wait for the render thread before touching the track or the synth: two writers
        // on one synth (the old loop still rendering while a new one starts) corrupt the sound.
        renderer?.join(JOIN_TIMEOUT_MS)
        renderer = null
        output?.let {
            runCatching { it.stop() }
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

        /** ~46 ms per write: small enough to react fast, large enough to be cheap. */
        const val CHUNK = 2048
        private const val JOIN_TIMEOUT_MS = 1000L
    }
}
