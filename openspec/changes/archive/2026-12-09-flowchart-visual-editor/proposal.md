# Visual editing for flowcharts (#102, first modeling slice)

## Why

Diagrams are written only as Mermaid code. Students who don't know the syntax can't build a flowchart, and those who do still have to edit text to rename a box or add a step. The owner asked for both ways: Mermaid code and visual editing. This is the first slice of the `engineering-mode` change ("visual editing for the explicitly supported diagram subset").

## What changes

- The web diagram editor gets a **Code / Visual** switch for flowcharts (`flowchart` or `graph`).
- **Visual mode** is the drawn diagram itself, made editable. Mermaid keeps doing the layout, so the result always matches the code:
  - click a box to rename it, change its shape (box, rounded, pill, decision, circle), add the next step, connect it to another box, or delete it;
  - click an arrow to set its label or delete it;
  - "+ Box" adds a box, and a selector changes the direction (top-down or left-right).
- **Code stays the source of truth.** Every visual edit rewrites the Mermaid code through `web/src/core/flowchart.js`, a pure model that parses the supported subset and writes it back.
- **Nothing the editor doesn't understand is lost.** Subgraphs, styles, classes, clicks and comments are kept verbatim, in their place. A note says some lines stay code-only. Statements the editor does understand are rewritten in a canonical form: one edge per line, labels quoted.
- **Data:** no change (`kind=diagram`, `data.code`), so Android and older clients keep working.

## Out of scope (next slices)

- Visual editing for sequence, class, ER and state diagrams.
- Visual editing on Android (the preview already matches the web since #134).
- Free positioning: Mermaid has no coordinates, and layout stays automatic.

## Testing

- Unit tests (`node --test`) for parse, write and round-trip, including preserved unsupported lines, quoting, chains and every shape.
- A Playwright spec that builds a flowchart visually and checks the saved code.
