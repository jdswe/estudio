# Spotify music in Estudio

## Why

Estudio already plays generated lofi and live radio. Many students already pay for Spotify and want their own playlists while they study, without leaving the app or losing the focus timer. This change lets them connect Spotify and control it from the Estudio music panel.

## What changes

- Connect and disconnect a Spotify account from the web music panel or Account settings.
- Show the current track and control it (play/pause, previous, next) from Estudio.
- Keep the existing lofi and radio sources untouched: Spotify is one more source.
- Explain clearly when Spotify is not configured, the session expired, or the account cannot stream in the browser (no Premium).
- Document the Spotify app registration and redirect URIs. No client secret in the repo.

## Scope

Web first. Android needs the Spotify app and its App Remote SDK is deprecated, so the Android step is separate and may only control an external player.

## Risks

- Access and refresh tokens are powerful: store them like the Supabase session, never in URLs, logs or analytics.
- OAuth redirects must be exact (PKCE, no open redirect), and the client ID is public but the secret is not.
- Playback limits: the Web Playback SDK streams in the browser and requires Spotify Premium; without it only an already-active device can be controlled. Rate limits (429) and no active device are common.
- Spotify content cannot be downloaded or cached, and cannot be streamed outside its SDKs.
- The music panel must keep working when Spotify is unavailable; it must never break lofi or radio.
