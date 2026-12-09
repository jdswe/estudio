## ADDED Requirements

### Requirement: Feature folders
Each user-facing feature SHALL live in its own folder (web `web/src/features/<name>/`, Android `feature/<name>/`) holding its view, its state or handlers, and its pure rules.

#### Scenario: Adding a feature
- **WHEN** a developer adds a new feature
- **THEN** they create a new feature folder and register it in `app`, without editing another feature

### Requirement: Layer dependency rules
Code SHALL only depend inward: `app → features → shared/ui → core` on the web and `app → feature → core.ui/core.domain ← core.data` on Android. A feature SHALL NOT import another feature, and Android features SHALL NOT import `core.data`.

#### Scenario: Forbidden import
- **WHEN** a change makes a feature import another feature, or `core` import a feature
- **THEN** CI fails (`tools/check-layers.mjs` on the web, `ArchitectureTest` on Android) and names the file and the edge

### Requirement: Domain rules are framework-free
Android business rules and repository interfaces SHALL live in `core.domain` with no Android, data or UI imports. Web rules SHALL live in each feature's `model.js` or in `core`, without DOM access.

#### Scenario: Unit-testing a rule
- **WHEN** a rule is tested
- **THEN** it runs as a plain JVM or Node test, without a device, browser or network

### Requirement: Behavior is preserved
The migration SHALL NOT change user-visible behavior, stored data or the sync protocol.

#### Scenario: Each migration step
- **WHEN** a migration PR is opened
- **THEN** Playwright, Android unit tests, lint and the layer checks all pass
