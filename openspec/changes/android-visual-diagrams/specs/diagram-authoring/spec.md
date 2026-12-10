## ADDED Requirements

### Requirement: Visual diagram editing on Android
The Android app SHALL offer a Visual mode for the diagram types the web edits visually (flowchart, sequence, ER and class), where elements are selected on the drawn diagram and edited in a native panel, and every edit SHALL be saved as Mermaid code.

#### Scenario: Rename a box on a phone
- **WHEN** the user opens a flowchart on Android, switches to Visual, taps a box and changes its text
- **THEN** the drawing shows the new text and the saved code has the new label, as on the web

#### Scenario: Unsupported lines on Android
- **WHEN** a diagram with lines the visual editor does not understand is edited on Android
- **THEN** those lines stay unchanged in the code, and the panel says some lines stay code-only

### Requirement: One set of diagram rules
The web and Android visual editors SHALL use the same diagram models and editing rules, so the same edit produces the same code on both.

#### Scenario: Same edit, same code
- **WHEN** the same element is renamed to the same text on the web and on Android
- **THEN** both save identical Mermaid code
