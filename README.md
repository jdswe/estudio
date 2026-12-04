# Estudio

Study and productivity app for students and software engineers: pomodoro focus timer, tasks by week and subject, calendar with time blocks, habits, projects (kanban), notes and handwriting notebooks, diagrams (UML, ER, use cases) and **Bit**, an AI assistant that organizes your work and turns your notes and PDFs into study material.

**Web:** https://jdswe.github.io/estudio/ · **Android:** `android/` (Kotlin, in progress)

Your data syncs between web and Android through the same Supabase account.

## Repository structure

```
estudio/
├── web/                 Progressive Web App (vanilla JS, no build step)
├── android/             Native Android app (Kotlin + Jetpack Compose)
├── supabase/            Edge functions (Bit) and database notes
├── docs/                Architecture, decisions and guides
└── .github/             CI, deploy, issue and PR templates
```

## Getting started

### Web
No build step. Serve the `web/` folder with any static server:

```bash
python3 -m http.server 8765 --directory web
```

Open http://localhost:8765.

### Android
Requires JDK 17+ and the Android SDK (see [`android/README.md`](android/README.md)):

```bash
cd android && ./gradlew assembleDebug
```

## How we work

- Every change starts as an **issue** (user story or bug) on the [project board](https://github.com/users/jdswe/projects).
- Work happens on a **branch** named `type/<issue>-short-name`, for example `feat/12-android-login`.
- Commits follow [Conventional Commits](https://www.conventionalcommits.org/).
- Changes reach `main` only through a **pull request** that passes CI and is squash-merged.

Details in [CONTRIBUTING.md](CONTRIBUTING.md). Architecture in [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md). Security in [SECURITY.md](SECURITY.md).

## Tech

| Layer | Technology |
|---|---|
| Web | HTML, CSS, vanilla JavaScript (ES5), Service Worker, Mermaid |
| Android | Kotlin, Jetpack Compose, Material 3, Room, Ktor |
| Backend | Supabase (Postgres + Row Level Security, Auth, Edge Functions) |
| AI | Groq free plan (`openai/gpt-oss-120b`, `llama-3.3-70b-versatile`) |
| CI/CD | GitHub Actions, GitHub Pages |
