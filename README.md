<div align="center">

# Estudio

**Focus, tasks, calendar and notes for students and engineers. Built-in AI assistant.**

[Open the app](https://jdswe.github.io/estudio/) · [Board](https://github.com/jdswe/estudio/issues) · [Changelog](CHANGELOG.md)

![Home](docs/screenshots/home.png)

</div>

## Features

| | |
|---|---|
| ⏱️ **Pomodoro** | Focus timer, sessions per subject, lofi music |
| ✅ **Tasks** | By week and subject, priorities, kanban projects |
| 📅 **Calendar** | Classes, time blocks and your free time |
| 📝 **Files** | Markdown notes, handwriting notebooks, UML / ER diagrams |
| 🔥 **Habits** | Daily check-ins and streaks |
| 🤖 **Bit** | AI that plans your day and turns PDFs into study notes |

Syncs between devices with your account. Works offline. English, Español, Português.

<table>
<tr>
<td><img src="docs/screenshots/calendar.png" alt="Calendar"></td>
<td><img src="docs/screenshots/tasks.png" alt="Tasks"></td>
</tr>
<tr>
<td><img src="docs/screenshots/focus.png" alt="Focus"></td>
<td align="center"><img src="docs/screenshots/mobile.png" alt="Mobile" width="80%"></td>
</tr>
</table>

## Run locally

```bash
python3 -m http.server 8765 --directory web
```

## Project

```
web/        PWA, vanilla JS, no build step
android/    Kotlin + Jetpack Compose (in progress)
supabase/   Database and the Bit edge function
docs/       Architecture and screenshots
```

**Stack:** JavaScript · Kotlin · Supabase (Postgres, Auth, RLS) · Groq · GitHub Actions

[Architecture](docs/ARCHITECTURE.md) · [Web architecture decision](docs/ARCHITECTURE.md#web-client-architecture-decision) · [Contributing](CONTRIBUTING.md) · [Security](SECURITY.md)
