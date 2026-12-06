# Safe execution and preview

## ADDED Requirements

### Requirement: Explicit isolated execution

Code execution MUST be initiated by the user for a specific document. It MUST run in an isolated environment with bounded time, memory and output, and MUST NOT have access to account data, application storage, arbitrary files or network access by default.

#### Scenario: Run supported code

- GIVEN a language has an approved isolated runner
- WHEN the user explicitly selects Run
- THEN only the selected source is passed to the runner and results, errors and limit termination are shown in the document.

#### Scenario: Cancel or exceed a limit

- GIVEN code is running
- WHEN the user cancels it or it exceeds a configured limit
- THEN execution stops, the user sees why it stopped, and no background run continues.

#### Scenario: Unsupported runner

- GIVEN a language has no approved isolated runner
- WHEN the user opens Code Lab
- THEN no Run action is offered for that language.

### Requirement: Sandboxed web preview

HTML/CSS/JavaScript previews MUST be isolated from the Estudio application and MUST NOT access the user's session, local storage, account data or network by default.

#### Scenario: Preview a web document

- GIVEN an HTML/CSS/JavaScript document is ready to preview
- WHEN the user explicitly opens Preview
- THEN it renders in an isolated surface with a visible return path to the editor.

#### Scenario: Preview attempts external access

- GIVEN preview code attempts to access application storage or an external network resource
- WHEN the preview runs
- THEN the access is blocked by the isolation policy and the application remains unaffected.

### Requirement: Bounded algorithm tracing

Algorithm examples and supported flowcharts MUST be traceable with explicit inputs and bounded steps. Diagram tracing MUST NOT silently invoke an unrestricted language runtime.

#### Scenario: Trace a flowchart

- GIVEN a supported flowchart has valid source
- WHEN the user supplies inputs and starts tracing
- THEN Estudio displays the current step and resulting state and stops at completion or the configured step limit.
