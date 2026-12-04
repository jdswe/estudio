/* Lofi generativo: piano eléctrico con acordes de jazz, bajo, batería suave con swing,
   crujido de vinilo y lluvia opcional. Todo se genera en vivo con Web Audio (sin archivos, funciona offline). */
(function () {
  "use strict";
  var ctx = null, master, musicBus, pianoFilter, noiseBuf, crackleSrc, rainSrc, rainGain, crackleGain, timer = null;
  var playing = false, step = 0, nextTime = 0, chordIdx = 0, prog = 0, vol = 0.7, rain = false;
  var BPM = 74, STEP = 60 / BPM / 4; // semicorcheas

  function hz(m) { return 440 * Math.pow(2, (m - 69) / 12); }
  // progresiones (notas MIDI). Voicings de 7ª/9ª al estilo lofi.
  var PROGS = [
    [[50, 53, 57, 60, 64], [43, 53, 57, 59, 64], [48, 52, 55, 59, 62], [45, 52, 55, 60, 64]], // Dm9 G13 Cmaj9 Am9
    [[53, 57, 60, 64, 67], [52, 55, 59, 62, 67], [50, 53, 57, 60, 64], [48, 52, 55, 59, 62]], // Fmaj9 Em7 Dm9 Cmaj9
    [[45, 52, 55, 60, 64], [50, 53, 57, 60, 65], [43, 50, 53, 57, 60], [48, 52, 55, 59, 64]]  // Am9 Dm7 G9 Cmaj7
  ];
  var PENTA = [72, 74, 76, 79, 81, 84];

  function makeNoise() {
    var len = ctx.sampleRate * 2, b = ctx.createBuffer(1, len, ctx.sampleRate), d = b.getChannelData(0), last = 0;
    for (var i = 0; i < len; i++) { var w = Math.random() * 2 - 1; last = (last + 0.02 * w) / 1.02; d[i] = last * 3.5; } // ruido marrón
    return b;
  }
  function makeCrackle() {
    var len = ctx.sampleRate * 4, b = ctx.createBuffer(1, len, ctx.sampleRate), d = b.getChannelData(0);
    for (var i = 0; i < len; i++) {
      d[i] = (Math.random() * 2 - 1) * 0.012;
      if (Math.random() < 0.00035) { var amp = Math.random() * 0.6; for (var k = 0; k < 40 && i + k < len; k++) d[i + k] += amp * Math.exp(-k / 6) * (Math.random() > 0.5 ? 1 : -1); }
    }
    return b;
  }

  function init() {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    master = ctx.createGain(); master.gain.value = 0;
    var lp = ctx.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = 4200; lp.Q.value = 0.4;
    var comp = ctx.createDynamicsCompressor(); comp.threshold.value = -18; comp.ratio.value = 3;
    master.connect(lp); lp.connect(comp); comp.connect(ctx.destination);
    musicBus = ctx.createGain(); musicBus.gain.value = 0.9; musicBus.connect(master);
    pianoFilter = ctx.createBiquadFilter(); pianoFilter.type = "lowpass"; pianoFilter.frequency.value = 1500; pianoFilter.connect(musicBus);
    // eco suave para dar espacio
    var dl = ctx.createDelay(); dl.delayTime.value = STEP * 3; var fb = ctx.createGain(); fb.gain.value = 0.28;
    var wet = ctx.createGain(); wet.gain.value = 0.22; pianoFilter.connect(dl); dl.connect(fb); fb.connect(dl); dl.connect(wet); wet.connect(musicBus);
    noiseBuf = makeNoise();
    crackleSrc = ctx.createBufferSource(); crackleSrc.buffer = makeCrackle(); crackleSrc.loop = true;
    crackleGain = ctx.createGain(); crackleGain.gain.value = 0.5; crackleSrc.connect(crackleGain); crackleGain.connect(master); crackleSrc.start();
    rainSrc = ctx.createBufferSource(); rainSrc.buffer = noiseBuf; rainSrc.loop = true;
    var rf = ctx.createBiquadFilter(); rf.type = "bandpass"; rf.frequency.value = 1400; rf.Q.value = 0.3;
    rainGain = ctx.createGain(); rainGain.gain.value = 0; rainSrc.connect(rf); rf.connect(rainGain); rainGain.connect(master); rainSrc.start();
  }

  function epiano(midi, t, dur, v) {
    var o1 = ctx.createOscillator(), o2 = ctx.createOscillator(), g = ctx.createGain();
    o1.type = "sine"; o2.type = "triangle"; o1.frequency.value = hz(midi); o2.frequency.value = hz(midi) * 2.001;
    o1.detune.value = (Math.random() - 0.5) * 8; // "cinta" ligeramente desafinada
    var g2 = ctx.createGain(); g2.gain.value = 0.18; o2.connect(g2); g2.connect(g); o1.connect(g); g.connect(pianoFilter);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + 0.015);
    g.gain.exponentialRampToValueAtTime(v * 0.45, t + 0.4); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o1.start(t); o2.start(t); o1.stop(t + dur + 0.05); o2.stop(t + dur + 0.05);
  }
  function bass(midi, t, dur) {
    var o = ctx.createOscillator(), g = ctx.createGain(); o.type = "sine"; o.frequency.value = hz(midi - 12);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.32, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(musicBus); o.start(t); o.stop(t + dur + 0.05);
  }
  function kick(t) {
    var o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.setValueAtTime(120, t); o.frequency.exponentialRampToValueAtTime(42, t + 0.12);
    g.gain.setValueAtTime(0.55, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.35); o.connect(g); g.connect(musicBus); o.start(t); o.stop(t + 0.4);
  }
  function noiseHit(t, type, freq, dur, v) {
    var s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    s.buffer = noiseBuf; f.type = type; f.frequency.value = freq; s.connect(f); f.connect(g); g.connect(musicBus);
    g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.start(t, Math.random()); s.stop(t + dur + 0.02);
  }
  function snare(t) { noiseHit(t, "bandpass", 1900, 0.18, 0.5); var o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.value = 190; g.gain.setValueAtTime(0.12, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.1); o.connect(g); g.connect(musicBus); o.start(t); o.stop(t + 0.12); }
  function hat(t, v) { noiseHit(t, "highpass", 7500, 0.05, v); }

  function schedule() {
    while (nextTime < ctx.currentTime + 0.15) {
      var s = step % 16, swing = s % 2 === 1 ? STEP * 0.18 : 0, t = nextTime + swing;
      var chords = PROGS[prog], ch = chords[chordIdx];
      if (s === 0) { // acorde, rasgueado suave
        ch.forEach(function (n, i) { epiano(n + 12, t + i * 0.018, STEP * 15, 0.11); });
        bass(ch[0], t, STEP * 6);
      }
      if (s === 10) bass(ch[0] + (Math.random() < 0.5 ? 7 : 0), t, STEP * 5);
      if (s === 0 || s === 7 || (s === 10 && Math.random() < 0.5)) kick(t);
      if (s === 4 || s === 12) snare(t);
      if (s % 2 === 0) hat(t, s % 4 === 0 ? 0.14 : 0.08); else if (Math.random() < 0.2) hat(t, 0.05);
      if ((s === 6 || s === 14 || s === 3) && Math.random() < 0.35) epiano(PENTA[Math.floor(Math.random() * PENTA.length)], t, STEP * 6, 0.07);
      nextTime += STEP; step++;
      if (step % 16 === 0) { chordIdx = (chordIdx + 1) % 4; if (chordIdx === 0 && step % 128 === 0) prog = (prog + 1) % PROGS.length; }
    }
  }

  window.Lofi = {
    get playing() { return playing; },
    get rain() { return rain; },
    get volume() { return vol; },
    play: function () {
      if (!ctx) init();
      if (ctx.state === "suspended") ctx.resume();
      if (playing) return; playing = true; step = 0; chordIdx = 0; nextTime = ctx.currentTime + 0.1;
      master.gain.cancelScheduledValues(ctx.currentTime); master.gain.setTargetAtTime(vol, ctx.currentTime, 0.6);
      timer = setInterval(schedule, 25);
    },
    stop: function () {
      if (!playing) return; playing = false; clearInterval(timer);
      master.gain.setTargetAtTime(0, ctx.currentTime, 0.4);
    },
    toggle: function () { this.playing ? this.stop() : this.play(); return playing; },
    setVolume: function (v) { vol = v; if (ctx && playing) master.gain.setTargetAtTime(v, ctx.currentTime, 0.1); },
    setRain: function (on) { rain = on; if (!ctx) init(); rainGain.gain.setTargetAtTime(on ? 0.35 : 0, ctx.currentTime, 0.8); if (on && !playing) { if (ctx.state === "suspended") ctx.resume(); master.gain.setTargetAtTime(vol, ctx.currentTime, 0.6); } if (!on && !playing) master.gain.setTargetAtTime(0, ctx.currentTime, 0.4); }
  };
})();
