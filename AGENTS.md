# AGENTS.md

Rules for AI agents (and people) working in this repo. Read this before changing anything.

## Read first

- `docs/ARCHITECTURE.md`, `docs/AUTH_SECURITY.md`, `CONTRIBUTING.md`, `SECURITY.md`, `CHANGELOG.md`
- Open issues and the board: https://github.com/users/jdswe/projects/6

## How work flows

1. **Issue first.** Every change starts from an issue (`gh issue create`), and it is moved to *In progress* before coding and *In review* when the PR opens. Small fixes can reference an existing issue.
2. **Branch per issue**, never push to `main` directly: `feat/<issue>-slug`, `fix/<issue>-slug`, `refactor/`, `docs/`, `test/`, `security/`, `chore/`.
3. **Conventional commits in English**, one idea per commit, with `Refs #n` or `Closes #n`.
4. **PR against `dev`** (release PRs go `dev` → `main`) with the repo template, `Closes #n`, what was tested and (for UI) screenshots. Squash merge only, with the three checks green: *Web checks*, *Secret scan*, *Android build*. The full model is in `docs/GIT-WORKFLOW.md`.
5. **Keep history linear.** Update your branch with `git fetch origin && git rebase origin/main`. Never merge `main` into a feature branch: a merge commit forks the graph and makes review and bisecting harder. `git pull` must run with `--rebase` (the repo config already sets `pull.rebase` and `merge.ff=only`).
6. **Update** `CHANGELOG.md` ([Unreleased]) and, for web changes, bump `VERSION` in `web/sw.js` and `?v=` in `web/index.html`.

## Checks before a PR

- web: `for f in web/*.js $(find web/src -name '*.js'); do node --check "$f"; done`, `node tools/check-layers.mjs` and the Playwright suite (`cd tests && npx playwright test`)
- android: `cd android && ./gradlew testDebugUnitTest lintDebug assembleDebug` (lint treats warnings as errors)
- supabase: review the migration and RLS policies; never apply secrets

## Hard rules

- **No secrets** (keys, tokens, passwords) in code, commits, issues or PRs. They live in the Supabase dashboard or local files ignored by git.
- Escape user content in HTML (`esc()`), never `innerHTML` raw, only `http(s)`/`mailto` links, AI output is untrusted.
- Every user text is translated: EN, ES and PT (web `i18n.js`, Android `values*`).
- Use the in-app dialog, not `confirm()`/`alert()`.
- Keep the design system: CSS tokens on the web, Material 3 on Android.
- Do not touch `main`, `supabase/` migrations or another agent's branch without saying so in the issue.

## Spec-driven changes (OpenSpec)

Medium and large features start as a spec before code, following https://openspec.dev/ :

1. Issue with the problem and acceptance criteria (label `needs-spec`).
2. A change proposal in `openspec/changes/<change-id>/`: `proposal.md` (why), `tasks.md` (steps), and delta specs for the affected capabilities (`specs/<capability>/spec.md` with `ADDED/MODIFIED/REMOVED Requirements`).
3. Review the proposal, then implement the tasks, then archive the change.

Small fixes (typo, one-line bug) skip the spec.

## Architecture at a glance

- `android/`: Kotlin + Compose, MVVM with clean layers: `feature/<name>/` (Screen + its own ViewModel), `ui/` (shared UI, `LocalAppServices`), `domain/` (models, rules and the interfaces ViewModels depend on), `data/` (Room, Supabase, `Repository` implementing those interfaces), `platform/` (services, workers, schedulers), `navigation/` and the root package (entry points, manual DI in `EstudioApp`). Features never import `data` or `platform`; `ArchitectureTest` fails on any layer violation. Text in `values/`, `values-es/`, `values-pt/`.
- `web/`: native ES modules in `web/src/{app,features,shared/ui,core}` (layer rules in `docs/adr/0001-feature-layered-architecture.md`, checked by `node tools/check-layers.mjs`), localStorage-first with a Supabase sync layer, CSP in `index.html`.
- `supabase/`: migrations, RLS policies, `bit` Edge Function. Templates in `supabase/templates/`.
- `supabase/functions/`: Edge Functions; CORS, JSON replies and the bearer token come from `_shared/http.ts`.
- `docs/`: architecture and guides. `tests/`: Playwright e2e for the web.
