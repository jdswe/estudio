# Diagram authoring

## ADDED Requirements

### Requirement: Categorized modeling templates

The workspace MUST offer templates for algorithms and flowcharts; UML use-case, class, sequence, activity, state, component and deployment models; architecture/system design; conceptual, logical and relational data models; and UI wireframes and screen flows. A template MUST state its source format and supported editing capabilities.

#### Scenario: Choose a diagram template

- GIVEN the user opens Software Modeling or Data Modeling
- WHEN they browse templates
- THEN templates are grouped by purpose and a new diagram opens with valid starter source.

### Requirement: Source and visual editing

For each diagram type marked as visually editable, the editor MUST let users switch between visual editing and source editing without losing supported content. The source MUST remain available as a readable, exportable fallback.

#### Scenario: Round-trip supported diagram

- GIVEN a valid diagram in a supported visual subset
- WHEN the user edits it visually, switches to source and then back
- THEN the supported nodes, labels and relationships remain unchanged.

#### Scenario: Unsupported syntax

- GIVEN source contains syntax the visual editor cannot represent
- WHEN the user opens visual editing
- THEN Estudio preserves the original source and explains which content is not visually editable.

### Requirement: Safe diagram preview and portable export

Diagram previews MUST treat source as untrusted and use the repository's strict rendering policy. Users MUST be able to export the original portable source for each supported format.

#### Scenario: Malformed diagram

- GIVEN invalid or malicious diagram source
- WHEN the user previews it
- THEN Estudio shows a localized error or readable source fallback without executing embedded HTML or script.

#### Scenario: Export source

- GIVEN a Mermaid, Excalidraw or supported imported diagram
- WHEN the user exports it
- THEN the exported file contains the original source/scene, not only a rendered image.

### Requirement: User-provided data-model import

Data modeling MUST allow reverse-engineering only from SQL or schema text/files explicitly provided by the user. It MUST NOT connect to or scan a live database or third-party system.

#### Scenario: Import SQL schema

- GIVEN the user selects a local SQL/schema source
- WHEN they request a model
- THEN Estudio parses the supplied content locally, reports unsupported statements and keeps the original source unchanged.

### Requirement: Existing whiteboard and draw.io interoperability

Engineering mode MUST reuse existing Excalidraw whiteboards. Support for draw.io import/export MUST be evaluated for license, data preservation, offline operation and mobile accessibility before it is advertised as supported.

#### Scenario: Open an existing whiteboard

- GIVEN the user has an Excalidraw board
- WHEN they open it from Engineering mode
- THEN it remains the same board item and edits do not create a duplicate.

#### Scenario: Unsupported draw.io operation

- GIVEN an import/export operation is not supported
- WHEN the user encounters it
- THEN the UI identifies the limitation and does not silently convert or discard the source.
