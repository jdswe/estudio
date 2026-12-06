# File previews

## ADDED Requirements

### Requirement: Readable Android document previews

Android Files MUST provide a readable Preview mode for supported notes, diagrams, notebooks and whiteboards, while preserving an editable source mode where the file type has source content.

#### Scenario: Markdown note preview

- GIVEN a synced Markdown note
- WHEN the user opens Preview
- THEN headings, lists, task checkboxes, block quotes and fenced code are rendered as readable content instead of raw Markdown markers.

#### Scenario: Diagram preview

- GIVEN a synced diagram with valid supported source
- WHEN the user opens Preview
- THEN Android renders its visual diagram from local content and keeps the original source available in Edit mode.

#### Scenario: Notebook preview

- GIVEN a synced notebook with pages and strokes
- WHEN the user opens Preview
- THEN Android renders its pages and drawing strokes without showing serialized page data as the document.

#### Scenario: Whiteboard preview

- GIVEN a synced whiteboard scene
- WHEN the user opens Preview
- THEN the existing native whiteboard renderer displays the scene.

#### Scenario: Edit and preview switching

- GIVEN a document with unsaved edits
- WHEN the user switches between Edit and Preview
- THEN the preview reflects the edits and switching modes does not discard them.

#### Scenario: Malformed or unsupported content

- GIVEN a document with malformed or unsupported preview data
- WHEN the user opens Preview
- THEN Android avoids a crash and provides a readable source fallback.

#### Scenario: Offline preview

- GIVEN a supported document already stored locally
- WHEN the device is offline and the user opens Preview
- THEN its preview remains available without a network request.
