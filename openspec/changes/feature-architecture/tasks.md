# Tasks

## 0. Decision
- [ ] Review this proposal; record the decision as an ADR in docs/ARCHITECTURE.md (supersedes the 2026-12-05 web ADR)

## 1. Guardrails first
- [ ] Web: `tests/arch.spec.js` enforcing the import rules (starts permissive, tightens as features move)
- [ ] Android: Konsist architecture test for package rules
- [ ] CI runs both

## 2. Web
- [ ] Switch to native ES modules for the existing files (`type="module"`, explicit imports, no new globals); service worker caches the module list
- [ ] Create `src/app` (router, action registry, shell) and `src/core`
- [ ] Move one feature per PR into `src/features/<name>/{view,actions,model}.js`: tasks, calendar, focus, habits, notes, projects, files, bit, music, auth, settings, search, home, clock
- [ ] Split `styles.css` into tokens, base, components and per-feature files
- [ ] `app.js` removed; `main.js` only bootstraps

## 3. Android
- [ ] Move theme and shared composables to `core/ui`
- [ ] Split `Repository` into Item, Auth and Sync repositories behind `AppContainer`
- [ ] One feature per PR into `feature/<name>/` with Screen, ViewModel and UiState files; `ui/ViewModels.kt` removed
- [ ] Business rules that live in ViewModels move to `core/domain`

## 4. Close
- [ ] docs/ARCHITECTURE.md and AGENTS.md describe the final layout
- [ ] Archive this change
