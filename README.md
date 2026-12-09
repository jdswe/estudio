<div align="center">

# Estudio

A calm study planner for web and Android: focus sessions, tasks, classes, notes and habits, with an assistant (Bit) that organizes them for you. Your data syncs across devices and stays usable offline.

[Open the web app](https://jdswe.github.io/estudio/) · [Android APK](https://github.com/jdswe/estudio/actions/workflows/android.yml?query=branch%3Amain) · [Changelog](CHANGELOG.md) · [Issues](https://github.com/jdswe/estudio/issues)

<img src="docs/screenshots/home.jpg" alt="Estudio home: today's progress, schedule with free time, pomodoro and habits" width="820">

</div>

## Features

| | What it does |
|---|---|
| **Focus** | Pomodoro with short and long breaks, session history, built-in lofi and live radio |
| **Tasks and projects** | Deadlines, priorities, subjects and boards from to-do to done |
| **Calendar** | Classes, meetings and study blocks, with your free time highlighted |
| **Files** | Markdown notes, handwriting notebooks, whiteboards and diagrams in folders |
| **Habits** | Daily check-ins and streaks |
| **Bit** | Turns a message, syllabus or PDF into tasks, events, projects and notes |
| **Accounts** | Email, Google or GitHub sign-in; works without an account too |

English, Spanish and Portuguese. Light and dark themes.

## Screenshots

<table>
<tr>
<td width="50%"><img src="docs/screenshots/calendar.jpg" alt="Week calendar with classes, a meeting and free time"></td>
<td width="50%"><img src="docs/screenshots/focus.jpg" alt="Focus timer with the lofi player"></td>
</tr>
<tr>
<td><img src="docs/screenshots/notes.jpg" alt="Markdown note with a table, checklist and SQL code inside nested folders"></td>
<td><img src="docs/screenshots/landing.jpg" alt="Public landing page"></td>
</tr>
</table>

<p align="center">
<img src="docs/screenshots/mobile.jpg" alt="Estudio web on a phone" width="260">
&nbsp;&nbsp;
<img src="docs/screenshots/android-login.jpg" alt="Android app sign-in with Google and GitHub" width="260">
</p>

## Run it

**Web** (no build step):

```bash
python3 -m http.server 8765 --directory web
```

Then open http://localhost:8765. End-to-end tests: `cd tests && npm ci && npx playwright test`.

**Android** (JDK 17 and the Android SDK):

```bash
cd android && ./gradlew assembleDebug
```

The APK lands in `android/app/build/outputs/apk/debug/`. Every build on `main` also publishes it as the `estudio-debug-apk` artifact of the [Android workflow](https://github.com/jdswe/estudio/actions/workflows/android.yml?query=branch%3Amain).

## Project

```
web/        PWA in vanilla JavaScript, offline-first, no build step
android/    Kotlin + Jetpack Compose, encrypted session, background sync
supabase/   Postgres with row-level security, and Bit's edge function
tests/      Playwright end-to-end tests (desktop, tablet, phone)
docs/       Architecture, auth security and screenshots
```

**Stack:** JavaScript · Kotlin · Supabase · GitHub Actions · GitHub Pages

[Architecture](docs/ARCHITECTURE.md) · [Auth security](docs/AUTH_SECURITY.md) · [Contributing](CONTRIBUTING.md) · [Security](SECURITY.md) · [Privacy](https://jdswe.github.io/estudio/privacy.html) · [Terms](https://jdswe.github.io/estudio/terms.html)
