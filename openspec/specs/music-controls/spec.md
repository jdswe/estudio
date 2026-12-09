# music-controls Specification

## Purpose

TBD - created by archiving change header-music-controls. Update Purpose after archive.

## Requirements

### Requirement: Music controls stay in the top bar

The web app MUST keep local-music and active live-radio controls in a stable header location beside the profile control, without showing a persistent floating player over workspace content.

#### Scenario: Live radio is playing

- **WHEN** a user starts a live-radio station
- **THEN** its compact playback controls appear in the header beside the profile
- **AND** the collapsed player does not cover workspace content
- **AND** the user can stop radio or intentionally expand its video

#### Scenario: Local music is playing

- **WHEN** a user starts local Lofi
- **THEN** the local-music control remains in the header beside the profile and indicates active playback

#### Scenario: Narrow viewport

- **WHEN** the app is displayed on a narrow phone viewport while radio is playing
- **THEN** the controls remain reachable in the header
- **AND** the page does not gain horizontal overflow
