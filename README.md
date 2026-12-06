<div align="center">

# Estudio

Study planner for web and Android: focus sessions, tasks, classes, notes and habits. Syncs across devices and works offline.

[Open the web app](https://jdswe.github.io/estudio/) · [Issues](https://github.com/jdswe/estudio/issues) · [Changelog](CHANGELOG.md)

<img src="docs/screenshots/home.png" alt="Estudio home with today's progress and schedule" width="760">

</div>

## Features

| Feature | What it does |
|---|---|
| Focus | Pomodoro timer, session history, local Lofi and live radio |
| Tasks and projects | Deadlines, priorities, subjects and project boards |
| Calendar | Classes, study blocks and available time |
| Files | Markdown notes, handwriting notebooks, whiteboards and diagrams |
| Habits | Daily tracking and streaks |
| Bit | Organizes tasks and notes from your requests and documents |

Available in English, Spanish and Portuguese.

## Screenshots
<table>
<tr>
<td><img src="docs/screenshots/focus.png" alt="Focus timer"></td>
<td><img src="docs/screenshots/tasks.png" alt="Tasks and deadlines"></td>
</tr>
<tr>
<td><img src="docs/screenshots/calendar.png" alt="Calendar and classes"></td>
<td><img src="docs/screenshots/mobile.png" alt="Estudio on a phone"></td>
</tr>
</table>

## Run locally

```bash
python3 -m http.server 8765 --directory web
```

## Project

```
web/        PWA, vanilla JS, no build step
android/    Kotlin + Jetpack Compose
supabase/   Database and the Bit edge function
docs/       Architecture and screenshots
```

**Stack:** JavaScript · Kotlin · Supabase · GitHub Actions

[Architecture](docs/ARCHITECTURE.md) · [Web architecture decision](docs/ARCHITECTURE.md#web-client-architecture-decision) · [Contributing](CONTRIBUTING.md) · [Security](SECURITY.md)
