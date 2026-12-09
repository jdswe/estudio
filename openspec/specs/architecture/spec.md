# architecture Specification

## Purpose

How Estudio's code is organized on the web, on Android and in the Edge Functions, so every feature can be read, changed and tested on its own (#156, ADR 0001).

## Requirements

### Requirement: Feature folders
Each user-facing feature SHALL live in its own folder (web `web/src/features/<name>/`, Android `feature/<name>/`) holding its view and its state or handlers. On Android each screen SHALL have its own ViewModel, one per file.

#### Scenario: Adding a feature
- **WHEN** a developer adds a new feature
- **THEN** they create a new feature folder and register it in `app` (web `FEATURES` in `app/main.js`, Android `navigation/EstudioRoot.kt`), without editing another feature

### Requirement: Layer dependency rules
Code SHALL only depend inward: `app → features → shared/ui → core` on the web, and `app (root, navigation, platform) → feature → ui → domain ← data` on Android. A feature SHALL NOT import another feature; web features talk to each other only through `Shell` commands. Android features SHALL NOT import `data` or `platform`.

#### Scenario: Forbidden import
- **WHEN** a change makes a feature import another feature, or a lower layer import a higher one
- **THEN** CI fails (`tools/check-layers.mjs` on the web, `ArchitectureTest` on Android) and names the file and the edge

### Requirement: Features depend on domain interfaces
Android ViewModels SHALL receive the `domain` interfaces they need (`ItemStore`, `AuthGateway`, `ProfileGateway`, `BitGateway`, `ChatHistory`, `FocusTimer`) and never a concrete repository. Screens SHALL reach the Android platform (language, music, reminders) only through `LocalAppServices`.

#### Scenario: Testing a ViewModel
- **WHEN** a ViewModel is unit-tested
- **THEN** it gets fakes or mocks of its interfaces, with no database, network or Android service

### Requirement: Domain rules are framework-free
Android business rules, models and interfaces SHALL live in `domain` with no Android, data or UI imports. Web rules SHALL live in `core` or in the feature, without DOM access.

#### Scenario: Unit-testing a rule
- **WHEN** a rule is tested
- **THEN** it runs as a plain JVM or Node test, without a device, browser or network

### Requirement: Edge Functions share their HTTP plumbing
Edge Functions SHALL answer CORS, JSON replies and read the bearer token through `supabase/functions/_shared/http.ts`, so these stay the same in every function.

#### Scenario: A new function
- **WHEN** a new Edge Function is added
- **THEN** it imports `http(methods)` and `bearer(req)` from `_shared` instead of copying them

### Requirement: Behavior is preserved
Refactors under this spec SHALL NOT change user-visible behavior, stored data or the sync protocol.

#### Scenario: Each refactor step
- **WHEN** a refactor PR is opened
- **THEN** Playwright, Android unit tests, lint and the layer checks all pass
