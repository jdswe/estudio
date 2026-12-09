package com.jdswe.estudio.domain

import kotlin.math.PI
import kotlin.math.sin

/** One lofi mood: tempo, 4-chord loop, pentatonic scale for the melody and how bright it sounds. */
data class LofiTrack(
    val name: String,
    val bpm: Int,
    val brightness: Double,
    val drums: Drums,
    val chords: List<List<Int>>,
    val scale: List<Int>,
)

enum class Drums { Full, Soft, Minimal, Groove, None }

object LofiTracks {
    val all = listOf(
        LofiTrack(
            "Late night", 74, 0.35, Drums.Full,
            listOf(listOf(50, 53, 57, 60, 64), listOf(43, 53, 57, 59, 64), listOf(48, 52, 55, 59, 62), listOf(45, 52, 55, 60, 64)),
            listOf(72, 74, 76, 79, 81, 84),
        ),
        LofiTrack(
            "Rainy café", 66, 0.5, Drums.Soft,
            listOf(listOf(46, 53, 57, 60, 62), listOf(45, 52, 55, 60, 64), listOf(50, 53, 57, 60, 65), listOf(43, 50, 53, 58, 62)),
            listOf(69, 72, 74, 76, 79, 81),
        ),
        LofiTrack(
            "Sunday morning", 84, 0.45, Drums.Full,
            listOf(listOf(43, 50, 54, 57, 62), listOf(40, 50, 55, 59, 62), listOf(48, 52, 55, 59, 64), listOf(50, 54, 57, 60, 64)),
            listOf(74, 76, 79, 81, 83, 86),
        ),
        LofiTrack(
            "Study hall", 70, 0.25, Drums.Minimal,
            listOf(listOf(41, 52, 55, 60, 64), listOf(43, 53, 57, 60, 62), listOf(45, 52, 55, 59, 64), listOf(41, 52, 57, 60, 64)),
            listOf(72, 74, 77, 79, 81, 84),
        ),
        LofiTrack(
            "Midnight drive", 88, 0.3, Drums.Groove,
            listOf(listOf(45, 52, 55, 60, 64), listOf(41, 52, 57, 60, 64), listOf(43, 50, 55, 59, 62), listOf(40, 50, 55, 59, 62)),
            listOf(69, 72, 74, 76, 79, 81),
        ),
        LofiTrack(
            "Piano only", 60, 0.6, Drums.None,
            listOf(listOf(48, 55, 59, 64, 67), listOf(45, 52, 57, 60, 64), listOf(41, 53, 57, 60, 64), listOf(43, 50, 55, 59, 62)),
            listOf(72, 74, 76, 79, 81, 84, 86),
        ),
    )
}

private fun midiHz(m: Int): Double = 440.0 * Math.pow(2.0, (m - 69) / 12.0)

/**
 * A small generative lofi synth: electric piano chords, bass, soft drums, vinyl
 * crackle and optional rain, rendered to 16-bit mono PCM. Pure Kotlin so it can
 * be unit tested; [LofiPlayer] feeds it to AudioTrack.
 */
class LofiSynth(private val sampleRate: Int = 44100) {
    private enum class Kind { Piano, Bass, Kick, Snare, Hat }

    private class Voice(
        val kind: Kind,
        var freq: Double,
        var amp: Double,
        val decay: Double,
        var phase: Double = 0.0,
        var modPhase: Double = 0.0,
        var modIndex: Double = 0.0,
        var modRatio: Double = 1.0,
        var sweep: Double = 0.0,
    )

    private val voices = ArrayList<Voice>(40)
    private var track = LofiTracks.all[0]
    private var step = 0
    private var chord = 0
    private var samplesToStep = 0
    private var stepSamples = stepLength()
    /** Toggled from the UI thread while the render thread reads it. */
    @Volatile private var rain = false
    private var rainLP = 0.0
    private var brown = 0.0
    private var click = 0.0
    private var masterLP = 0.0
    private var lowCut = 0.0
    private var pianoLP = 0.0
    private val echo = DoubleArray(44100)
    private var echoPos = 0
    private var seed = 12345L

    /** Deterministic noise so tests are stable. */
    private fun noise(): Double {
        seed = seed * 6364136223846793005L + 1442695040888963407L
        return (seed ushr 33).toDouble() / 1_073_741_823.5 - 1.0
    }

    fun setTrack(index: Int) {
        track = LofiTracks.all[((index % LofiTracks.all.size) + LofiTracks.all.size) % LofiTracks.all.size]
        step = 0; chord = 0; stepSamples = stepLength(); samplesToStep = 0
    }

    fun setRain(on: Boolean) { rain = on }

    /** Coefficient of a one-pole low-pass with its corner at [hz]. */
    private fun onePole(hz: Double): Double = 1 - kotlin.math.exp(-2 * PI * hz / sampleRate)

    private fun stepLength(): Int = (sampleRate * 60.0 / track.bpm / 4).toInt()

    private fun note(kind: Kind, midi: Int, amp: Double, decay: Double, modIndex: Double = 0.0, modRatio: Double = 1.0, sweep: Double = 0.0) {
        voices += Voice(kind, midiHz(midi), amp, decay, modIndex = modIndex, modRatio = modRatio, sweep = sweep)
    }

    private fun nextStep() {
        val s = step % 16
        if (s == 0) {
            chord = (chord + 1) % track.chords.size
            track.chords[chord].forEachIndexed { i, m -> note(Kind.Piano, m + 12, 0.11 - i * 0.012, 0.99997, 0.35, 2.0) }
            note(Kind.Bass, track.chords[chord].first() - 12, 0.18, 0.999985)
        }
        if (s == 8) track.chords[chord].take(3).forEachIndexed { i, m -> note(Kind.Piano, m + 24, 0.05 - i * 0.012, 0.999975, 0.3, 2.0) }
        if (track.drums != Drums.None) {
            if (s == 0 || s == 10 || (track.drums == Drums.Groove && s == 6)) note(Kind.Kick, 47, 0.32, 0.9994, sweep = 0.99985)
            if (s == 4 || s == 12) note(Kind.Snare, 55, 0.09, 0.9992)
            if (s % 2 == 0) note(Kind.Hat, 0, if (s % 4 == 0) 0.035 else 0.022, 0.9975)
        }
        if (s % 4 == 2 && noise() > track.brightness - 0.2) {
            note(Kind.Piano, track.scale[(step / 4) % track.scale.size], 0.06, 0.99996, 0.3, 2.0)
        }
        // Swing: the on-beat 16th is longer, the off-beat shorter, like the web player.
        samplesToStep = (stepSamples * if (s % 2 == 0) 1.18 else 0.82).toInt()
        step++
    }

    private fun voiceSample(v: Voice): Double {
        var out = 0.0
        when (v.kind) {
            Kind.Piano -> {
                out = sin(v.phase + v.modIndex * sin(v.modPhase)) * v.amp
                v.modPhase += 2 * PI * v.freq * v.modRatio / sampleRate
            }
            Kind.Bass -> out = sin(v.phase) * v.amp
            Kind.Kick -> {
                out = sin(v.phase) * v.amp
                v.freq = (v.freq * v.sweep).coerceAtLeast(45.0)
            }
            Kind.Snare -> {
                val n = noise()
                v.modPhase += 0.35 * (n - v.modPhase)
                out = (n - v.modPhase) * v.amp * 0.8 + sin(v.phase) * v.amp * 0.3
            }
            Kind.Hat -> {
                val n = noise()
                v.modPhase += 0.7 * (n - v.modPhase)
                out = (n - v.modPhase) * v.amp
            }
        }
        v.phase += 2 * PI * v.freq / sampleRate
        v.amp *= v.decay
        return out
    }

    /** Fills [out] with the next samples. Returns how many were written. */
    fun render(out: ShortArray): Int {
        // Same corners as the web player: master low-pass at 4.2 kHz, piano between 1.2 and 2.8 kHz
        // depending on the track, so the piano keeps the harmonics a phone speaker can play.
        val cutoff = onePole(4200.0)
        val pianoCut = onePole(1200.0 + track.brightness * 1600.0)
        for (i in out.indices) {
            if (samplesToStep <= 0) nextStep()
            samplesToStep--
            var mel = 0.0
            var perc = 0.0
            var j = 0
            while (j < voices.size) {
                val v = voices[j]
                val x = voiceSample(v)
                if (v.kind == Kind.Piano || v.kind == Kind.Bass) mel += x else perc += x
                if (v.amp < 0.0008) voices.removeAt(j) else j++
            }
            // A short echo on the melodic bus gives the space the web has.
            pianoLP += pianoCut * (mel - pianoLP)
            val delayLen = (stepSamples * 3).coerceIn(1, echo.size - 1)
            val read = echoPos % delayLen
            val delayed = echo[read]
            echo[read] = pianoLP + delayed * 0.3
            echoPos = (echoPos + 1) % delayLen
            var s = pianoLP + delayed * 0.18 + perc
            // Vinyl: brown noise bed plus a click about three times a second (noise() is in -1..1).
            brown = (brown + 0.02 * noise()) / 1.02
            s += brown * 0.1
            if (noise() < -0.99985) click = 0.12
            if (click > 0.001) { s += click * noise(); click *= 0.85 }
            // Optional rain, a soft filtered noise.
            if (rain) { rainLP += 0.25 * (noise() - rainLP); s += rainLP * 0.05 }
            // Drop the sub-bass the phone speaker cannot reproduce, then warm low-pass and soft clip.
            lowCut += 0.0085 * (s - lowCut); s -= lowCut
            masterLP += cutoff * (s - masterLP)
            val raw = masterLP * 1.25
            val v = raw / (1 + kotlin.math.abs(raw))
            out[i] = (v * Short.MAX_VALUE).toInt().toShort()
        }
        return out.size
    }

    companion object {
        /** Linear ramp over the whole buffer, used to start and stop without a click. */
        fun fade(buffer: ShortArray, fadeIn: Boolean) {
            val n = buffer.size
            if (n == 0) return
            for (i in buffer.indices) {
                val g = if (fadeIn) i.toDouble() / n else (n - 1 - i).toDouble() / n
                buffer[i] = (buffer[i] * g).toInt().toShort()
            }
        }
    }
}
