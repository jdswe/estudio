// Playwright config for the web app. Run from tests/: npm test
const { defineConfig, devices } = require("@playwright/test");

module.exports = defineConfig({
  testDir: "./specs",
  timeout: 45_000,
  fullyParallel: false,
  reporter: [["list"]],
  use: {
    baseURL: "http://127.0.0.1:4173",
    serviceWorkers: "block",
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
    // The one-time storage notice is dismissed; storage-notice.spec.js covers it on a clean profile.
    storageState: { cookies: [], origins: [{ origin: "http://127.0.0.1:4173", localStorage: [{ name: "es.notice", value: "1" }] }] },
    // Tests never reach the real backend: page.route / routeWebSocket stubs still answer,
    // anything left unstubbed (e.g. the Realtime socket) fails instead of hitting production.
    launchOptions: { args: ["--host-resolver-rules=MAP *.supabase.co 127.0.0.1:9"] },
  },
  webServer: {
    command: "python3 -m http.server 4173 --bind 127.0.0.1 --directory ../web",
    url: "http://127.0.0.1:4173/index.html",
    reuseExistingServer: !process.env.CI,
    timeout: 30_000,
  },
  projects: [
    { name: "desktop", use: { ...devices["Desktop Chrome"], viewport: { width: 1280, height: 800 } } },
    { name: "tablet", use: { ...devices["Desktop Chrome"], viewport: { width: 768, height: 1024 } } },
    { name: "phone", use: { ...devices["Desktop Chrome"], viewport: { width: 375, height: 812 } } },
  ],
});
