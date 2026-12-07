# Spotify music

## ADDED Requirements

### Requirement: Connect a Spotify account

The web app MUST let a signed-in user connect and disconnect their Spotify account with the OAuth Authorization Code flow with PKCE.

#### Scenario: Connecting

- GIVEN the user is signed in and Spotify is configured
- WHEN they choose Connect Spotify
- THEN the app starts the PKCE flow and, after the callback, stores the session for later playback calls
- AND no client secret is used in the browser

#### Scenario: Disconnecting

- GIVEN a connected Spotify account
- WHEN the user disconnects
- THEN the stored tokens are removed and the music panel stops showing Spotify controls

### Requirement: Playback controls

The app MUST show the current Spotify track and offer play/pause, previous and next when a Spotify device is available.

#### Scenario: Controlling playback

- GIVEN a connected account with an active device
- WHEN the user presses play, pause, previous or next
- THEN the command is sent to Spotify and the panel reflects the new state within a moment

#### Scenario: No active device

- GIVEN a connected account without an active Spotify device
- WHEN the user opens the Spotify controls
- THEN the app explains that they need to open Spotify on a device first, without an error dialog

### Requirement: Availability and fallbacks

The app MUST NOT present Spotify as a working option when it is not configured, and MUST explain any limitation instead of failing silently.

#### Scenario: Not configured

- GIVEN the Spotify client ID is missing
- WHEN the music panel is opened
- THEN the Spotify option is hidden or disabled with a short explanation

#### Scenario: No Premium for in-browser playback

- GIVEN a connected account without Spotify Premium
- WHEN the user tries to stream inside Estudio
- THEN the app explains it and offers to control an external Spotify player instead

#### Scenario: Expired session or rate limit

- GIVEN the access token expired or Spotify answers 429
- WHEN a playback call is made
- THEN the app refreshes once or shows a localized message and keeps lofi and radio usable

### Requirement: Privacy and localization

Spotify tokens MUST be treated like the Supabase session, and every new text MUST be translated into EN, ES and PT.

#### Scenario: Tokens never leak

- GIVEN a Spotify session
- WHEN the app handles it or logs an error
- THEN tokens never appear in the URL, console logs or analytics

#### Scenario: Language

- GIVEN any supported language
- WHEN the Spotify UI is shown
- THEN all its text is in that language
