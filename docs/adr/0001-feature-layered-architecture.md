# ADR 0001: Feature-based, layered architecture for web and Android

- Status: accepted
- Date: 2026-12-09
- Issue: #156 · OpenSpec change: `openspec/changes/archive/2026-12-09-feature-architecture` (spec: `openspec/specs/architecture`)

## Context

Estudio grew feature by feature, and the code is now organized by file type, not by what it does:

- **Web:** 20 scripts sit side by side in `web/`, and they talk through `window.*` globals in a fixed `<script>` order. `app.js` is ~1,900 lines and mixes the landing and login, every view, forms, the Bit chat, search, event wiring and boot. One change touches a big shared file, and nothing stops a view from reaching into storage or the network.
- **Android:** the 7 ViewModels share one `ui/ViewModels.kt`, the screens are flat in `ui/`, and `Repository` (~450 lines) mixes auth, items, settings, chat, avatars and sync. The ViewModels depend on that concrete class, so the rules can't be tested without it.
- **Supabase:** the Edge Functions repeat CORS and auth code.

We want code that a new contributor (person or agent) can navigate, test and extend without editing shared files. Behavior must not change.

## Options considered

| Option | Good | Bad | Verdict |
|---|---|---|---|
| Keep as is, split big files | Cheapest | Still no boundaries; files grow back | No |
| MVC by type (`views/`, `controllers/`, `models/`) | Familiar | A feature is spread over 3 folders; still shared hotspots | No |
| MVVM only (Android today) | Standard on Android | Doesn't say where business rules and data live | Part of the answer |
| Feature-sliced / vertical slices | A feature lives in one folder; adding one touches no other | Needs rules for shared code | **Yes**, as the folder axis |
| Clean Architecture (domain ← data, ui → domain) | Testable rules, swappable data | Ceremony if applied everywhere | **Yes**, as the layer axis, kept light |

## Decision

**Feature slices on the outside, clean layers on the inside, with dependency rules checked in CI.**

### Web (vanilla JS, no build step)

Native ES modules (`<script type="module">`), so imports are explicit and checkable. The site stays static on GitHub Pages with no bundler.

```
web/src/
  app/        main.js (boot), router.js, events.js (delegated actions → feature handlers)
  features/   <name>/ view.js (render HTML), actions.js (handlers), model.js (pure rules and queries)
  shared/ui/  dom helpers, toast and dialog, icons, markdown, generic components
  core/       config, i18n, store (localStorage), sync (Supabase), util (pure)
```

Rules: `core` imports only `core`. `shared` imports `core` and `shared`. A feature imports `core`, `shared` and its own folder; it never imports another feature (it uses `core` events or the app). Only `app` imports features. Tests may use the small `window` test hooks that `app/main.js` exposes on purpose (`Sync`, `MD`, `BIT`).

### Android (Kotlin, Compose)

Clean Architecture + MVVM, packaged by feature. The core layers keep their existing package names (`domain`, `data`, `ui`). Renaming them would only churn the code and change Android component names: a scheduled reminder alarm points at `data.ReminderReceiver` by class name.

```
com.jdswe.estudio/
  (root)               app layer: EstudioApp + AppContainer (manual DI), MainActivity, services
                       (stay at the root because the manifest and launcher refer to them by name)
  navigation/          EstudioRoot (tabs, login gate, welcome) and the shell ViewModel
  domain/              core domain: models, rules, repository interfaces (pure Kotlin)
  data/                core data: Room, Supabase, session, repository implementations, sync, schedulers
  ui/                  core UI: theme, shared components (ConfirmDialog, EmptyState), Bit, backdrop, avatar
  feature/<name>/      <Name>Screen.kt, <Name>ViewModel.kt, state
```

Rules:
- `domain` imports no Android, data or UI code.
- `data` imports `domain`.
- `ui` imports `domain`.
- `feature.*` imports `ui` and `domain`. It never imports `data` (ViewModels take interfaces) and never another feature.
- The root and `navigation` see everything, to wire it.
- One ViewModel per file.

### Supabase

Shared Edge Function code (CORS, auth, JSON errors) goes in `supabase/functions/_shared/`. Each function keeps a thin `index.ts` and testable pure modules.

### Enforcement

- `tools/check-layers.mjs` (no dependencies) reads the web imports and fails CI on a forbidden edge or an import cycle.
- `ArchitectureTest` (JUnit) reads the Kotlin source imports and fails `testDebugUnitTest` on a forbidden edge.
- SOLID in practice: one reason to change per file; ViewModels depend on interfaces (DIP); a new feature is a new folder (OCP).

## Consequences

- Good: features are found, owned and tested in one place; rules are unit-testable; shared hotspots go away; agents get explicit boundaries.
- Cost: a series of mechanical PRs; native modules need the service worker file list updated; `window` test hooks become explicit.
- No user-visible change. Playwright, unit tests and lint stay green after every step.
