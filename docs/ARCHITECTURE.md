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

No build step, ES5 in a single IIFE:

| Module | Responsibility |
|---|---|
| `Store` (`store.js`) | local item store (localStorage `es.items`), dirty tracking, settings |
| `Sync` | Supabase auth + push/pull |
| `Timer` | pomodoro state machine |
| `views.<route>` | one render function per screen, returns HTML |
| action dispatcher | `data-action` clicks routed to `studyAction`, `bitAction`, `inkAction`, `cmdAction`… |
| `Chat` / `bitLoop` | Bit chat, tool calls applied locally |
| `T()` (`i18n.js`) | translations en / es / pt |

`sw.js` caches the app shell for offline use; bump `VERSION` and `?v=` on every release.

## Android (`android/`)

Kotlin + Jetpack Compose, MVVM, single activity:

```
ui/         Compose screens + ViewModels (StateFlow)
domain/     models (Task, Habit, …) mapped from Item
data/
  local/    Room database: items table mirroring Supabase + dirty flag
  remote/   Ktor client for Supabase Auth and REST
  sync/     SyncRepository (push dirty, pull since) + WorkManager periodic job
  auth/     session store (encrypted DataStore)
```

The Android app writes to Room first and syncs with the same protocol as the web, so both clients stay consistent.

## Bit (`supabase/functions/bit`)

Deno edge function. Receives Anthropic-style messages and tool definitions, calls Groq (OpenAI-compatible), and returns tool calls that the client executes locally (`create_task`, `create_note`, `create_diagram`, `update_note`…). The client keeps the data; the function never writes to the database.

## Web client architecture decision

### ADR: Keep a framework-free, modular JavaScript client

- **Status:** Accepted
- **Date:** 2026-12-05
- **Scope:** `web/`

#### Context

The web app is a static PWA hosted on GitHub Pages. It has no build step, and its service worker caches the app shell for offline use. `app.js` still owns several responsibilities—storage, sync, timer, views and actions—and is being split incrementally under issue #21. The Markdown, date/time, icon, theme, UI, store, sound, sync, timer, music, Bit, queries and calendar helpers have already been extracted;

The extracted files are currently classic scripts loaded in dependency order by `index.html`. Each uses an IIFE and, where needed, exposes a narrow API on `window`. They are responsibility-based modules, but they do **not** yet use native ES module `import`/`export` syntax.

#### Options considered

1. Continue with vanilla JavaScript, extracting focused files and keeping the static, no-build deployment.
2. Convert the files to native browser ES modules (`import`/`export`) without adopting a framework.
3. Adopt a UI framework and its associated build and dependency toolchain.

#### Decision

Choose option 1 for now. Continue splitting `app.js` by responsibility without changing behavior or adding a framework, bundler or runtime dependency. Keep the existing local-first data model and hash-based navigation. Treat conversion to native ES module syntax as a separate decision if the current script-loading pattern becomes a practical constraint; the current files should not be described as native ES modules.

#### State model

- **Domain data:** `Store` owns the user's items in local storage (`es.items`), including dirty state. Views read and update items through this layer.
- **Remote sync:** `Sync` manages Supabase authentication and pushes/pulls item records. Local writes remain available offline; remote changes reconcile through the shared item model.
- **Settings and timer:** settings and timer state are persisted locally. `S()` supplies app settings, while `Timer` owns the active Pomodoro state; completed focus sessions are stored as `session` items and sync like other data.
- **Transient UI state:** the current route, selected records and other view interaction state live in the running page and are not a second domain-data store.

#### Routing

Navigation uses URL hashes, for example `#inicio`, `#foco` and `#tareas`. Links carry their route in the hash; the `hashchange` listener calls `render()`, which normalizes legacy aliases, selects the matching entry in `views`, and updates the `#view` container. Unknown routes fall back to Home. This keeps deep links and browser back/forward behavior without a client-side routing dependency.

#### Testing strategy

- Run `node --check` for each `web/*.js` file to catch syntax errors.
- Run the Playwright suite in `tests/`. Smoke tests exercise every route at desktop (1280 px), tablet (768 px) and phone (375 px) widths and check console errors, horizontal overflow, untranslated keys and seeded XSS payloads.
- Playwright interaction tests cover CRUD flows, the in-app confirmation dialog, Pomodoro start/pause/reset and command-palette search.
- For each extraction in issue #21, verify script ordering and service-worker asset coverage as well as running the browser suite; keep the refactor behavior-neutral.

#### Consequences

This keeps deployment, offline behavior and the current small dependency surface simple, and lets the existing Playwright suite validate the app without introducing a framework-specific test layer. The trade-off is that script order and shared `window` APIs must remain explicit, and the large `app.js` continues to require disciplined incremental extraction. Revisit this decision if measured maintenance or feature needs justify a native-module migration or framework; do so in a separate issue with migration scope and tests defined first.
