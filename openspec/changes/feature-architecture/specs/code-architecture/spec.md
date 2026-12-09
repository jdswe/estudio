# Code architecture

## ADDED Requirements

### Requirement: Package by feature

Web and Android code MUST be grouped by feature, with shared code in a core layer and reusable UI in a shared UI layer.

#### Scenario: Adding a feature

- GIVEN a developer adds a new feature
- WHEN they create its files
- THEN the view, state holder and actions live together in `features/<name>/` (web) or `feature/<name>/` (Android)
- AND no file outside that folder needs to change except the router or navigation registration.

### Requirement: Dependency rule

Features MUST depend only on core and shared UI. Core MUST NOT depend on any feature. A feature MUST NOT import another feature.

#### Scenario: Forbidden import

- GIVEN a feature file imports another feature or core imports a feature
- WHEN CI runs
- THEN the architecture test fails and names the forbidden import.

### Requirement: Unidirectional data flow

Views MUST render from state and send user events to a controller or ViewModel. Only the data layer writes to storage or the network.

#### Scenario: Completing a task

- GIVEN the tasks view shows a task
- WHEN the user checks it
- THEN the view sends an event, the feature writes through the store or repository
- AND the view re-renders from the new state without writing to storage itself.

### Requirement: Behavior-neutral migration

Each migration step MUST keep existing behavior, pass the web Playwright suite and the Android unit tests and lint, and ship as its own pull request.

#### Scenario: Moving a feature

- GIVEN a feature is moved to its new folder
- WHEN the pull request is opened
- THEN all existing tests pass without being changed to match new behavior.
