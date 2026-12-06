# Engineering workspace

## ADDED Requirements

### Requirement: Cross-platform Engineering mode

The web and Android clients MUST provide an Engineering mode alongside Student mode. Changing modes MUST only change navigation, templates and workspace presentation; it MUST NOT move, delete, duplicate or rewrite user documents.

The selected mode MUST use the existing synced `setting` item field `mode`, with `student` as the default. Android MUST preserve unrelated setting fields when changing the mode, and Bit's context MUST reflect the selected mode.

#### Scenario: Switch modes

- GIVEN a signed-in user has existing tasks and files
- WHEN they switch between Student and Engineering modes
- THEN the selected mode is saved in the shared settings item
- AND all existing items remain available with their original ids and contents.

#### Scenario: Android reads and changes the shared mode

- GIVEN a user's shared settings item contains `mode=engineer`
- WHEN Android loads the settings
- THEN Engineer is selected
- AND changing to Student updates only the `mode` field and preserves the other settings.

#### Scenario: Engineering mode on Android

- GIVEN the user selects Engineering mode on Android
- WHEN the mode becomes active
- THEN the user can reach the same engineering document categories supported by that client
- AND any unsupported editing or execution capability is clearly identified.

### Requirement: Engineering categories

Engineering mode MUST organize work into Algorithms and Flow, Software Modeling, Data Modeling, UI/UX, and Code Lab categories. Each category MUST provide relevant templates or examples and MUST reuse the existing Files library rather than create a separate collection.

#### Scenario: Create from a category

- GIVEN the user opens an Engineering category
- WHEN they choose a template
- THEN Estudio creates one document in the existing library with a category-appropriate type and source.

#### Scenario: Existing documents

- GIVEN the user already has notes, diagrams or whiteboards
- WHEN they open Engineering mode
- THEN those documents remain accessible without copying them into a new workspace.

### Requirement: Shared offline-first documents

Engineering documents MUST remain readable and editable offline after they have been stored locally. Web and Android MUST preserve item ids, source, title, folder, project and optional engineering metadata during edits and sync.

#### Scenario: Older client reads an Engineering document

- GIVEN an older client encounters a document with optional Engineering metadata
- WHEN it opens or saves that document
- THEN it can show the existing source as readable text
- AND it does not discard fields it does not understand.

#### Scenario: Document title

- GIVEN an Engineering document has a title
- WHEN its source is edited or exported
- THEN the title remains document metadata and is not automatically repeated in the source body.
