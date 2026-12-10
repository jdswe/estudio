# Tasks

## Phase 1: shared editing logic (web, no behaviour change)
- [ ] Move the per-type editors (parse, write, tappable elements, form, actions, change) into `web/src/shared/diagram-kinds.js`, with forms as data (fields and actions with translated labels).
- [ ] Make `diagram-editor.js` render those forms as HTML and keep its event plumbing.
- [ ] Layer check, unit tests and the full Playwright suite pass unchanged.

## Phase 2: Android
- [ ] Gradle task copying the models, `i18n.js` and `diagram-kinds.js` into generated assets.
- [ ] `assets/mermaid/editor.html` + `editor.js`: draw, mark tappable elements, post `{select, form, code, height, error}`, accept field changes and actions.
- [ ] Kotlin bridge (message parsing, call builder) with unit tests.
- [ ] Compose: Code / Visual switch on diagram notes, the form as a bottom panel, saving the code.
- [ ] Manual check on a phone for flowchart, sequence, ER and class diagrams; lint; `ArchitectureTest`.
- [ ] Docs: CHANGELOG, then archive this change and update `openspec/specs/diagram-authoring/spec.md`.
