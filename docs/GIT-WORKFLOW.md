# Git workflow

How changes move from an idea to production, like a small software company.

## Branches

| Branch | Purpose |
| --- | --- |
| `main` | **Production.** Always green and deployable. Protected: no direct pushes. |
| `dev` | **Integration/staging.** Optional in a one-person team, but where several in-progress features meet before a release. |
| `feat/<issue>-slug` | New functionality. |
| `fix/<issue>-slug` | Bug fix. |
| `hotfix/<issue>-slug` | Urgent production fix, branched from `main`. |
| `refactor/`, `docs/`, `test/`, `chore/`, `security/` | Everything that is not a feature or a bug. |

Branch from `main` (or from `dev` when a release is being assembled), one issue per branch, and delete it after the squash merge.

## Lifecycle of an issue

1. **Intake**: the idea becomes an issue with a story and acceptance criteria, labels (`type:`, `area:`, `priority:`) and a milestone.
2. **Triage**: it is placed on the board (*Backlog → Ready*).
3. **Development**: *In progress*; a branch, small commits, and the checks run locally.
4. **Review**: the PR opens (*In review*) with the template filled in; the three CI checks must be green; squash merge.
5. **Done**: the issue closes with "Closes #n" and the board moves it to *Done*.
6. **Release**: `main` is tagged (`vX.Y.Z`) and `CHANGELOG.md` gets the version section. The web deploys to GitHub Pages from `main`; the Android APK is built and installed manually.

## Releases

- SemVer: `MAJOR` for breaking data changes, `MINOR` for features, `PATCH` for fixes.
- The web version also lives in `web/sw.js` (`VERSION`) and `?v=` in `web/index.html`.
- Android: `versionCode` / `versionName` in `android/app/build.gradle.kts`.
- A release PR from `dev` to `main` summarizes everything in the CHANGELOG.

## Hotfixes

Branch `hotfix/<issue>` from `main`, fix, PR to `main`, then back-merge `main` into `dev` so the fix is not lost.

## Commit messages

Conventional Commits, in English:

```
feat(android): lofi music player
fix(web): stop the music on sign out
refactor(web): move the icon set to icons.js
docs: add AGENTS.md
```

One idea per commit; the body explains the why, and `Refs #n` / `Closes #n` links the issue.

## CI gates

Every PR runs:

- **Web checks**: JS syntax, no native dialogs, cache version matches assets, Playwright e2e.
- **Secret scan**: gitleaks.
- **Android build**: unit tests, lint (warnings as errors) and the debug APK.

Nothing merges without the three of them green.
