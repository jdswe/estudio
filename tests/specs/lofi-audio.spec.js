// Audio quality checks for the generative lofi (web/lofi.js), run on the real Web Audio graph.
const { test, expect } = require("@playwright/test");

test.skip(() => test.info().project.name !== "desktop", "audio is engine-level, one viewport is enough");

// Tap everything that reaches the speakers and watch for notes scheduled in the past.
const probe = () => {
  window.__audio = { peak: 0, clipped: 0, late: 0, started: 0 };
  const connect = AudioNode.prototype.connect;
  AudioNode.prototype.connect = function (dest, ...rest) {
    if (dest instanceof AudioDestinationNode && !this.context.__tap) {
      const a = this.context.createAnalyser(); a.fftSize = 2048; this.context.__tap = a;
      connect.call(this, a);
      const buf = new Float32Array(a.fftSize);
      setInterval(() => {
        a.getFloatTimeDomainData(buf);
        for (const v of buf) { const m = Math.abs(v); if (m > window.__audio.peak) window.__audio.peak = m; if (m >= 0.99) window.__audio.clipped++; }
      }, 20);
    }
    return connect.call(this, dest, ...rest);
  };
  for (const C of [OscillatorNode, AudioBufferSourceNode]) {
    const start = C.prototype.start;
    C.prototype.start = function (when = 0, ...rest) {
      window.__audio.started++;
      if (when > 0 && when < this.context.currentTime - 0.005) window.__audio.late++;
      return start.call(this, when, ...rest);
    };
  }
};

test.use({ launchOptions: { args: ["--autoplay-policy=no-user-gesture-required"] } });

test("every track plays below -1 dBFS without clipping", async ({ page }) => {
  await page.addInitScript(probe);
  await page.goto("/");
  await page.evaluate(() => { Lofi.setVolume(1); Lofi.setRain(true); Lofi.play(); });
  for (let i = 0; i < 6; i++) {
    await page.evaluate((i) => Lofi.setTrack(i), i);
    await page.waitForTimeout(2500);
  }
  const a = await page.evaluate(() => window.__audio);
  expect(a.started).toBeGreaterThan(50);
  expect(a.clipped, `peak ${a.peak.toFixed(3)}`).toBe(0);
  expect(a.peak).toBeLessThan(0.891); // -1 dBFS
  expect(a.peak).toBeGreaterThan(0.05); // and it is audible
});

test("a stalled main thread does not fire a burst of late notes", async ({ page }) => {
  await page.addInitScript(probe);
  await page.goto("/");
  await page.evaluate(() => Lofi.play());
  await page.waitForTimeout(800);
  // Simulate background-tab timer throttling: block the scheduler for 1.2 s.
  await page.evaluate(() => { const end = performance.now() + 1200; while (performance.now() < end); });
  await page.waitForTimeout(800);
  const a = await page.evaluate(() => window.__audio);
  expect(a.late).toBe(0);
});

test("changing track does not glide the echo pitch", async ({ page }) => {
  await page.addInitScript(() => {
    window.__glides = 0;
    const st = AudioParam.prototype.setTargetAtTime;
    AudioParam.prototype.setTargetAtTime = function (...args) {
      if (this.__isDelayTime) window.__glides++;
      return st.apply(this, args);
    };
    const cd = BaseAudioContext.prototype.createDelay;
    BaseAudioContext.prototype.createDelay = function (...args) { const d = cd.apply(this, args); d.delayTime.__isDelayTime = true; return d; };
  });
  await page.goto("/");
  await page.evaluate(() => { Lofi.play(); Lofi.next(); Lofi.next(); });
  expect(await page.evaluate(() => window.__glides)).toBe(0);
});
