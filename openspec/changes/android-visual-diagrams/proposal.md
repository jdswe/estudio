# Visual diagram editing on Android (#102, last slice)

## Why

On the web, flowcharts, sequence, ER and class diagrams can be edited on the drawing (#228, #233, #236, #237). On Android a diagram can only be edited as Mermaid text, which is hard to type on a phone. The owner asked for diagrams to be editable "with Mermaid code but also visually", on both apps.

## What changes

- The Android diagram screen gets the same **Code / Visual** switch as the web, for the same four diagram types.
- **Visual mode**: tap a box, participant, entity, class, arrow or relationship on the drawing; a bottom panel shows its fields (name, shape, arrow kind, cardinality, attributes, members…) and actions (add, connect, delete, move). Every change is saved as Mermaid code, exactly as on the web.
- **One implementation of the diagram rules.** Android does not port the four parsers to Kotlin. The WebView that already draws diagrams (#134) loads the web's pure models (`web/src/core/flowchart.js`, `sequence.js`, `er.js`, `classdiagram.js`) and `i18n.js`, copied into the APK assets by a Gradle task at build time, so they can't drift from the web.
- **The editing logic is shared, not duplicated.** The per-type editors in `web/src/features/library/diagram-editor.js` are split into:
  - `web/src/shared/diagram-kinds.js` (new, no DOM, no Store): for each type, parse/write, which SVG elements are tappable, the **form** for a selection (a list of field and action descriptors with translated labels), and how actions and field changes edit the model;
  - the web editor, which renders those forms as HTML, as it does today;
  - an Android page (`assets/mermaid/editor.html`), which draws, marks tappable elements and posts `{select}`, `{form}` and `{code}` messages. Compose renders the form natively (Material 3 text fields, dropdowns, buttons) and sends field changes and actions back.
- **Security stays as #134**: local assets only, no network, `script-src 'self'`, Mermaid `strict`. Messages are accepted only from the asset origin, and the code goes into the page as JSON, never as script.
- **Data:** no change (`kind=diagram`, `data.code`).

## Phases

1. Web refactor with no behaviour change: extract `diagram-kinds.js` and make the web editor render its forms. All existing unit and Playwright tests stay green.
2. Android: the Gradle copy task, `editor.html`, the bridge, the Compose form and the Code/Visual switch; flowcharts first, then the other three types (only the form renderer is new code, so they come together).

## Out of scope

- Drag and free positioning (Mermaid lays out the diagram).
- State and Gantt diagrams.

## Testing

- Web: the existing unit tests and `diagram-visual.spec.js` must pass unchanged after phase 1.
- Android: JVM unit tests for the bridge (message parsing, form descriptors to UI state, the JSON call builder); a manual check on a phone for each diagram type; lint and the architecture test.
