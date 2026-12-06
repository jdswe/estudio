# Code Lab

## ADDED Requirements

### Requirement: Supported source languages

Code Lab MUST support editing and source export for Java, Python, C#, HTML, CSS, JavaScript and SQL. Each code document MUST identify its language and use a matching source-file extension on export.

#### Scenario: Create a code document

- GIVEN the user selects a language
- WHEN a new code document opens
- THEN it contains a language-appropriate starter example and an editor with that language selected.

#### Scenario: Export code

- GIVEN a code document contains source
- WHEN the user exports it
- THEN Estudio downloads the source with the selected language's extension without injecting a title or other UI text.

### Requirement: Explicit language capabilities

Code Lab MUST state separately for every language whether it can be edited, previewed, executed or only exported. A preview or run action MUST be unavailable unless that capability is implemented and its isolation requirements are met.

#### Scenario: Language has no safe runtime

- GIVEN a language can be edited but no approved isolated runtime is available
- WHEN the user opens that document
- THEN editing and export remain available while run is clearly marked unavailable.

### Requirement: Preserve code documents

Code documents MUST use the shared Files library and survive offline edits and cross-client sync without losing language metadata or source. Existing note documents MUST continue to open as notes.

#### Scenario: Open code on another client

- GIVEN a code document has synced to the other client
- WHEN the user opens it there
- THEN the source and language are preserved and the client shows only the capabilities it supports.

#### Scenario: Edit existing note

- GIVEN a Markdown note is not marked as a code document
- WHEN the user opens it from Code Lab or Files
- THEN it remains a Markdown note and its body is not reinterpreted as executable code.
