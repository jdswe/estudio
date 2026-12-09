# Tasks

## 0. Decision
- [x] ADR 0001 and this proposal

## 1. Guardrails
- [x] `tools/check-layers.mjs` (web) + CI step
- [x] Android `ArchitectureTest` (JUnit, reads the source imports)

## 2. Web
- [x] 2.1 Turn the scripts into ES modules under `web/src/core` and `web/src/shared/ui`; `app.js` becomes `src/app/main.js`; service worker list and CSP updated; explicit `window` test hooks
- [x] 2.2 Extract `auth` (landing, sign-in, redirects)
- [x] 2.3 Extract `home`, `tasks`, `habits`
- [x] 2.4 Extract `calendar` (+ ics) and `focus` (timer, clock)
- [x] 2.5 Extract `library` (notes, notebooks, boards, diagrams) and `projects`
- [x] 2.6 Extract `bit` (mascot + chat), `search`, `music`, `settings`, `reminders`
- [x] 2.7 `src/app` holds only boot, routing and the action registry; the layer check is strict

## 3. Android
- [x] 3.1 Packages `app/`, `core/{domain,data,ui}`; one ViewModel per file in `feature/<name>/`
- [x] 3.2 Screens move into their features; `Root.kt` becomes `navigation/EstudioRoot.kt`
- [ ] 3.3 Repository interfaces in `core.domain` (auth, items, settings, chat, profile); `Repository` split into implementations; ViewModels depend on interfaces
- [ ] 3.4 `ArchitectureTest` strict (feature ↛ data, feature ↛ feature)

## 4. Repo
- [ ] `supabase/functions/_shared` (CORS, auth, errors)
- [ ] docs/ARCHITECTURE.md, AGENTS.md, CONTRIBUTING.md updated; archive this change
