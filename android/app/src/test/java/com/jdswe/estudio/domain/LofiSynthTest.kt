package com.jdswe.estudio.domain

import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Test
import kotlin.math.abs

class LofiSynthTest {
    private fun render(synth: LofiSynth, samples: Int = 8000): ShortArray {
        val out = ShortArray(samples)
        assertEquals(samples, synth.render(out))
        return out
    }

    @Test fun rendersAudibleAudioWithoutHardClipping() {
        val synth = LofiSynth(sampleRate = 8000)
        synth.setTrack(0)
        val buf = render(synth, 16_000)
        val peak = buf.maxOf { abs(it.toInt()) }
        assertTrue("should make sound, peak=$peak", peak > 200)
        assertEquals(0, buf.count { it == Short.MAX_VALUE || it == Short.MIN_VALUE })
        val mean = buf.average()
        assertTrue("centered noise should not add DC offset, mean=$mean", abs(mean) < 1_500)
    }


    @Test fun staysWarmInsteadOfScreeching() {
        val sr = 22050
        val synth = LofiSynth(sampleRate = sr).apply { setTrack(0) }
        val buf = render(synth, sr * 2)
        var crossings = 0
        for (i in 1 until buf.size) if ((buf[i - 1] < 0) != (buf[i] < 0)) crossings++
        val averageHz = crossings.toDouble() / buf.size * sr / 2
        assertTrue("demasiado brillante, ZCR medio=$averageHz Hz", averageHz < 3500)
    }

    @Test fun everyTrackRenders() {
        LofiTracks.all.indices.forEach { i ->
            val synth = LofiSynth(sampleRate = 8000)
            synth.setTrack(i)
            assertTrue(LofiTracks.all[i].name, render(synth, 2000).any { it.toInt() != 0 })
        }
    }

    @Test fun rainChangesTheSignalAndTrackIndexWraps() {
        val dry = LofiSynth(sampleRate = 8000).apply { setTrack(0) }
        val wet = LofiSynth(sampleRate = 8000).apply { setTrack(0); setRain(true) }
        val a = render(dry)
        val b = render(wet)
        assertTrue(a.indices.any { a[it] != b[it] })

        val synth = LofiSynth(sampleRate = 8000)
        synth.setTrack(LofiTracks.all.size + 2) // must wrap to a valid track
        assertTrue(render(synth, 1000).any { it.toInt() != 0 })
    }

    @Test fun everyTrackStaysBelowMinusOneDbfs() {
        val limit = (Short.MAX_VALUE * 0.891).toInt() // -1 dBFS
        for (i in LofiTracks.all.indices) {
            val synth = LofiSynth(sampleRate = 22_050)
            synth.setTrack(i)
            synth.setRain(true)
            val peak = render(synth, 22_050 * 8).maxOf { abs(it.toInt()) }
            assertTrue("${LofiTracks.all[i].name} peak=$peak", peak < limit)
        }
    }

    @Test fun fadesStartAndEndAtSilence() {
        val synth = LofiSynth(sampleRate = 8000)
        synth.setTrack(0)
        val a = render(synth, 2048).also { LofiSynth.fade(it, fadeIn = true) }
        assertEquals(0, a.first().toInt())
        val b = render(synth, 2048).also { LofiSynth.fade(it, fadeIn = false) }
        assertEquals(0, b.last().toInt())
    }

    /** Regression: the vinyl crackle once fired on half the samples and drowned the music in hiss. */
    @Test fun hissStaysFarBelowTheMusic() {
        for (i in LofiTracks.all.indices) {
            val synth = LofiSynth(sampleRate = 44_100)
            synth.setTrack(i)
            synth.setRain(true)
            val x = render(synth, 44_100 * 6)
            var lp = 0.0; var total = 0.0; var high = 0.0
            val a = 1 - kotlin.math.exp(-2 * Math.PI * 3000.0 / 44_100)
            for (v in x) { val d = v.toDouble(); lp += a * (d - lp); val h = d - lp; total += d * d; high += h * h }
            assertTrue("${LofiTracks.all[i].name}: ${"%.1f".format(100 * high / total)}% above 3 kHz", high / total < 0.05)
        }
    }
}
