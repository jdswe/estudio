# Architecture

```mermaid
flowchart LR
  W[Web PWA<br/>web/] -- REST + JWT --> DB[(Supabase Postgres<br/>public.items + RLS)]
  A[Android app<br/>android/] -- REST + JWT --> DB
  W -- JWT --> F[Edge Function<br/>bit]
  A -- JWT --> F
  F -- API key secret --> G[Groq LLM]
  W & A -- email/password --> AU[Supabase Auth]
```

## Data model

Everything a user owns is one table, so web and Android sync the same way:

| Column | Type | Notes |
|---|---|---|
| `user_id` | `uuid` | `auth.uid()`, part of the primary key |
| `id` | `text` | client-generated id, part of the primary key |
| `kind` | `text` | `task`, `class`, `event`, `habit`, `session`, `setting`, `project`, `folder`, `note`, `notebook`, `board`, `diagram` |
| `data` | `jsonb` | the item's fields (see below) |
| `deleted` | `boolean` | soft delete (tombstone) so deletions sync |
| `updated_at` | `timestamptz` | last write wins |

Main `data` shapes:

- **task:** `title, subject, due (YYYY-MM-DD), time, prio (1-3), notes, done, project, status`
- **habit:** `name, icon, order, log {YYYY-MM-DD: true}`
- **class:** `name, day (0-6), start, end, room, teacher, color`
- **event:** `title, type, date, start, end, color, notes, link`
- **session:** a finished pomodoro: `day, at, minutes, mode, taskId, subject`
- **note:** `title, body (Markdown), folder, project, pinned`

## Sync protocol

1. Local first: every change is written to local storage, marked *dirty* and stamped with `updated_at`.
2. **Push:** dirty items are upserted to `POST /rest/v1/items?on_conflict=user_id,id`.
3. **Pull:** `GET /rest/v1/items?updated_at=gt.<last sync>&order=updated_at.asc`. A remote row replaces the local one if the local one is not dirty and the remote one is newer.
4. Runs on start, after changes (debounced), on focus and periodically.

## Web (`web/`)

Native ES modules, no build step, served as static files. The layers and their rules come from [ADR 0001](adr/0001-feature-layered-architecture.md):

```
web/
  index.html, sw.js, manifest.webmanifest   entry points (must stay at the root: the service worker scope)
  privacy.html, terms.html                  public URLs linked from the OAuth consent screens
  assets/     fonts and icons
  src/
    app/        main.js: boot, routing, the data-action dispatcher, wiring between layers
                chrome.js: header, sidebar, mode switch, notices · reminders.js: in-app reminders
    features/   home, tasks, calendar, habits, focus, projects, library, bit, search, music, settings, auth
    shared/ui/  building blocks: dom, components (headers, empty states, form parts), avatar, shell,
                toast and dialog, icons, Markdown, Bit the mascot, theme, sound
    core/       config, i18n, store (localStorage), queries, diagrams, ics, sync (Supabase), timer, util
    pages/      standalone pages' code (legal)
    styles/     app.css
```

| Layer | May import |
|---|---|
| `core` | `core` |
| `shared` | `shared`, `core` |
| `features/<x>` | its own folder, `shared`, `core` (never another feature) |
| `app` | anything |

`node tools/check-layers.mjs` enforces the table and rejects import cycles in CI.

Lower layers don't call upward. They expose hooks that `app/main.js` fills (dependency inversion):

- `Store.onChange` → schedule a sync
- `Sync.hooks.notice` → toast
- `TIMER.hooks.chime/notify` → sound
- `CLOCK.hooks.musicPlaying` → music state

### Features

Each feature folder exports one object, for example `TasksFeature`, and `app/main.js` lists them in `FEATURES`:

| Field | Called |
|---|---|
| `views` | `{ route: () => html }` — the app renders `views[route]()` into `#view` |
| `actions` | `{ "data-action": (el, id, event) => … }` — the click dispatcher calls these first |
| `mounted(route, changed)` | after each render (scroll the calendar, mount a notebook canvas, draw diagrams) |
| `tick(route, now)` | every 500 ms while the app is open (the timer ring, the calendar's now line) |
| `synced()` | after data arrives from another device (Bit's chat) |

A feature registers its own `input`/`change`/`submit` listeners when it loads, matching by element id.

Features never import each other or the app. They reach them through `shared/ui/shell.js`:

- `Shell.render()`, `Shell.chrome()`, `Shell.route()`, `Shell.reroute()`, `Shell.version`, filled in by the app;
- `Shell.provide(name, fn)` / `Shell.command(name, ...args)`: a feature publishes a command and others call it by name, for example `tasks.form`, `calendar.eventForm`, `projects.open`, `library.open`, `library.newDoc`, `bit.toggle`, `music.player`, `auth.show`, `app.show`.

A large feature splits into files inside its folder (`bit/chat.js` + `bit/tools.js`, `library/library.js` + `notebook.js` + `diagrams.js`).

`window.Sync`, `window.MD`, `window.Store` and `window.Lofi` are set only as hooks for tests and debugging.

`sw.js` caches the app shell, including every module under `src/`; the layer check fails when a module is missing from its list. Bump `VERSION` and `?v=` on every release.

## Android (`android/`)

Kotlin + Jetpack Compose, MVVM with clean layers, single activity ([ADR 0001](adr/0001-feature-layered-architecture.md)):

```
com.jdswe.estudio/
  (root)          EstudioApp/AppContainer (manual DI), MainActivity
  navigation/     EstudioRoot: login gate, tabs, Bit welcome; builds each screen's ViewModel
  platform/       Android glue: FocusService, LofiService, FocusController, ReminderScheduler, SyncWorker
  feature/        auth, home, tasks, habits, focus, calendar, bit, files, projects, account
                  each: <Name>Screen.kt + <Name>ViewModel.kt (one ViewModel per screen)
  ui/             theme, Components, Bit, AppBackdrop, Avatar, Locale, AppServices, stateOf
  domain/         models, rules and the interfaces features depend on (pure Kotlin)
  data/           local/ (Room), remote/ (Supabase), auth/ (session), Repository, sync
```

Dependencies point inward: `app → feature → ui → domain`, and `data → domain`. Features never import `data` or the platform: a ViewModel receives the `domain` interfaces it needs, and `Repository` implements them.

| Interface (`domain`) | What it covers | Implemented by |
|---|---|---|
| `ItemStore` | the user's items in Room, sync state, `sync()` | `data.Repository` |
| `AuthGateway` | session, sign in/up/out, OAuth, delete account | `data.Repository` |
| `ProfileGateway` | username and profile photo | `data.Repository` |
| `BitGateway` | the Bit model and its tools | `data.Repository` |
| `ChatHistory` | the Bit chat kept on the phone | `data.BitChatStore` |
| `FocusTimer` | the pomodoro timer | `platform.FocusController` |
| `MusicControls`, `ReminderSwitch` | study music, reminders | `platform.LofiControls`, `platform.ReminderScheduler` |

Screens get the language switch, music and reminders from `LocalAppServices` (`ui`), which `MainActivity` provides. Typed lists shared by several screens (`tasks()`, `habits()`, `settings()`...) are extensions on `ItemStore` in `domain/ItemQueries.kt`.

Diagram notes on Android are drawn by Mermaid 11.4.1 (the web's version), shipped in `app/src/main/assets/mermaid/` and run in a locked-down WebView (`feature/files/MermaidDiagram.kt`): pages are served from the APK by `WebViewAssetLoader`, network and file access are off, a CSP allows only the local scripts, and the page answers only `{height}` or `{error}` to a listener bound to the app's asset origin. To update Mermaid, replace `mermaid.min.js` with the same version as `web/src/features/library/diagrams.js`.

`ArchitectureTest` (JUnit) checks the imports against these rules on every `testDebugUnitTest` and fails on any violation, and on a file holding more than one ViewModel.

The Android app writes to Room first and syncs with the same protocol as the web, so both clients stay consistent.

## Edge Functions (`supabase/functions/`)

`bit`, `delete-account` and `reminders` run on Deno. `_shared/http.ts` gives each one the same CORS headers, JSON replies and bearer-token parsing: `const { json, preflight } = http("POST")`.

## Bit (`supabase/functions/bit`)

Deno edge function. Receives Anthropic-style messages and tool definitions, calls Groq (OpenAI-compatible), and returns tool calls that the client executes locally (`create_task`, `create_note`, `create_diagram`, `update_note`…). The client keeps the data; the function never writes to the database.

## Web client architecture decision (superseded)

The 2026-12-05 decision kept classic scripts with `window` globals and deferred ES modules to a separate decision. [ADR 0001](adr/0001-feature-layered-architecture.md) (#156) is that decision: native ES modules, feature folders and enforced layers, still with no framework, bundler or build step. The state model, hash routing and testing strategy described there still apply.
