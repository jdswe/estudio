# diagram-authoring Specification

## Purpose

How diagrams are written in Estudio: Mermaid code is the source of truth, and the visual editor edits the supported subset without losing anything else (#102).

## Requirements

### Requirement: Visual flowchart editing on the web
The web diagram editor SHALL offer a Visual mode for Mermaid flowcharts where boxes and arrows are edited on the drawn diagram, and every edit SHALL be saved as Mermaid code.

#### Scenario: Build a flowchart without code
- **WHEN** the user switches a flowchart to Visual, adds a box, renames it and connects it to another box
- **THEN** the drawing shows the change and the saved code contains the new node, its label and the edge

### Requirement: Unsupported syntax is preserved
Visual edits SHALL keep every line the visual editor does not understand, unchanged and in place, and SHALL tell the user that those lines are only editable as code.

#### Scenario: Flowchart with a subgraph and styles
- **WHEN** a flowchart with `subgraph`, `classDef` and `style` lines is edited visually
- **THEN** those lines are still in the code after the edit, and the editor says some lines stay code-only

### Requirement: Round trip
For the supported subset, parsing the code and writing it back SHALL keep every node, label, shape, edge and edge label.

#### Scenario: Switching modes
- **WHEN** the user switches between Code and Visual without editing
- **THEN** the code is unchanged
