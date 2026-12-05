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

| Module (in `app.js`) | Responsibility |
|---|---|
| `Store` | local item store (localStorage `es.items`), dirty tracking |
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
