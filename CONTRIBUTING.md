# Contributing

## Workflow

The full branching model (main, dev, feature branches, releases and hotfixes) is in **[docs/GIT-WORKFLOW.md](docs/GIT-WORKFLOW.md)**.

1. **Issue first.** Every change has an issue: a *user story* for new functionality or a *bug report*. Use the templates.
2. **Board.** The issue goes to the project board: `Backlog → Ready → In progress → In review → Done`.
3. **Branch** from `main`:

   | Type | Branch |
   |---|---|
   | New feature | `feat/<issue>-short-name` |
   | Bug fix | `fix/<issue>-short-name` |
   | Refactor | `refactor/<issue>-short-name` |
   | Docs / tooling | `docs/…`, `chore/…`, `ci/…` |

4. **Commits** follow Conventional Commits: `type(scope): summary in imperative mood`.
   - Types: `feat`, `fix`, `refactor`, `perf`, `docs`, `test`, `chore`, `ci`, `build`, `style`.
   - Scopes: `web`, `android`, `bit`, `backend`, `ui`, `i18n`, `auth`, `sync`.
   - Breaking change: `feat(sync)!: …` plus a `BREAKING CHANGE:` footer.
5. **Pull request** into `dev` (release PRs go `dev` → `main`) using the template, with `Closes #<issue>`. CI must pass.
6. **Keep the branch linear.** Rebase onto `main` instead of merging it:
   `git fetch origin && git rebase origin/main`. A `git merge main` inside a feature branch
   creates a merge commit that breaks the graph; `git pull` must use `--rebase`.
7. **Squash merge.** The PR title becomes the commit on `main`, so it must also follow Conventional Commits.

## Definition of done

- Acceptance criteria of the issue are met
- Works on desktop and mobile, light and dark theme
- Texts translated (en / es / pt)
- No secrets, personal data or native browser dialogs (`alert`, `confirm`, `prompt`)
- Web: cache version bumped (`VERSION` in `web/sw.js` and `?v=` in `web/index.html`)
- Android: `./gradlew lint test assembleDebug` passes
- `CHANGELOG.md` updated under *Unreleased*

## Code style

- **Web:** ES5 inside one IIFE (no build step). Small, named functions. UI strings only through `T("key")` in `web/i18n.js`. Escape user content with `esc()` before inserting HTML.
- **Android:** Kotlin official style, Compose, MVVM with clean layers (see `docs/ARCHITECTURE.md`): one ViewModel per screen, depending on `domain` interfaces, never on `data` or `platform`. No business logic in composables.
- **Web:** a feature lives in `web/src/features/<name>/` and exports one object (views, actions, hooks); it never imports another feature and uses `Shell` commands instead.
- **Edge Functions:** use `supabase/functions/_shared/http.ts` for CORS, JSON and the bearer token.
- Comments explain *why*, not *what*.

## Releases

Versions follow `MAJOR.MINOR.PATCH`. A release is a tag `vX.Y.Z` on `main` with notes taken from `CHANGELOG.md`.
