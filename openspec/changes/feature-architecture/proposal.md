# Feature-based, layered architecture for web and Android

## Why

Both clients grew feature by feature on top of a flat layout:

- **Web:** 20 files side by side in `web/`. `app.js` still holds ~1,700 dense lines with every view, form, event handler and the login (129 `case` actions in one switch). Modules talk through globals on `window` and depend on script order in `index.html`.
- **Android:** every ViewModel lives in `ui/ViewModels.kt` (7 classes, ~500 lines); screens sit in one flat `ui/` package; `Repository.kt` (~360 lines) mixes items, auth and sync.

Adding a feature means editing big shared files, merges conflict often, and nothing stops one feature from reaching into another.

## Options compared

| Option | Fits web (no build, PWA) | Fits Android | Verdict |
|---|---|---|---|
| **MVC by layer** (`models/`, `views/`, `controllers/`) | Yes | Not idiomatic | Groups by technical role; a feature is spread across 3 folders and they keep growing. Rejected. |
| **Clean Architecture, strict** (entities, use cases, adapters, frameworks; module per layer) | Too heavy without a build | Possible | Many interfaces and mappers for a small team; slows delivery. Rejected as the base, reused for its dependency rule. |
| **MVVM + feature packages** (Google "Guide to app architecture", *Now in Android*) | — | Yes, official guidance | **Chosen for Android.** |
| **Feature-sliced / vertical slices** with one-way data flow, native ES modules | Yes, no bundler needed | — | **Chosen for web.** |

Shared principles on both platforms:

1. **Package by feature, then by layer inside the feature.** A feature folder holds its screen/view, its state holder and its actions.
2. **Dependency rule:** `features → core`, never `core → features`, and **features never import each other** (they navigate through the router or emit events).
3. **Unidirectional data flow:** state flows down to the view, user events flow up to a controller/ViewModel, which writes through the data layer.
4. **One responsibility per file**, with a soft limit of ~300 lines.

## What changes

### Web

```
web/
  index.html  sw.js  manifest.webmanifest  board.html
  src/
    main.js                  bootstrap: config, i18n, store, sync, router
    app/                     shell, router, action registry, layout
    core/                    store, sync, i18n, config, util, md, icons, theme, sound
    shared/ui/               dialog, toast, empty state, components
    features/
      home/  tasks/  calendar/  focus/  habits/  notes/  projects/
      files/  bit/  music/  auth/  settings/  search/  clock/
        view.js              pure render: state -> HTML (escaped)
        actions.js           registers its own data-action handlers
        model.js             queries and commands over Store
  styles/  tokens.css  base.css  components.css  features/*.css
```

- Native ES modules (`<script type="module">`, `import`/`export`), still with **no build step**; this supersedes the 2026-12-05 ADR, which deferred exactly this decision until script order became a constraint.
- The big `switch` of actions becomes a registry: each feature registers its handlers.
- The service worker caches the module graph.

### Android

```
com.jdswe.estudio
  app/                       EstudioApp, MainActivity, AppContainer, navigation
  core/data/                 ItemRepository, AuthRepository, SyncRepository, local, remote, auth, audio
  core/domain/               models, rules, use cases
  core/ui/                   theme, Bit, backdrop, dialogs, empty state
  feature/<name>/            <Name>Screen.kt, <Name>ViewModel.kt, <Name>UiState.kt
     auth  home  tasks  habits  focus  calendar  files  projects  bit  account
```

- One ViewModel per file exposing a single `StateFlow<UiState>`.
- Gradle modules (`:core:data`, `:feature:*`) are **out of scope**. Revisit when build time or team size makes packages insufficient.

### Guardrails

- Web: `tests/arch.spec.js` (Node, no browser) parses imports and fails when a forbidden edge appears.
- Android: an architecture unit test (Konsist) fails when `feature.a` imports `feature.b` or `core` imports `feature`.

## Scope

This is a structural refactor with **no behavior change**. Every step ships as its own PR to `dev` with the Playwright suite, Android unit tests and lint green.

## Risks

- **ES modules and the service worker:** a missing file in the cache list breaks offline use. Mitigation: generate the list from the module graph, plus an offline Playwright test.
- **Large moves hide behavior changes.** Mitigation: move first, change later; one feature per PR.
- **Parallel agents.** Mitigation: claim each feature step in the issue before starting.
