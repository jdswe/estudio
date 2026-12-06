# OAuth login

## ADDED Requirements

### Requirement: Public product landing

The web app MUST provide an unauthenticated product landing page that introduces Estudio and gives visitors clear access to sign-in and account creation. The Android app MUST continue to open directly to its native login screen.

#### Scenario: New web visitor

- GIVEN a visitor has no active session
- WHEN they open the web app
- THEN they can understand the product from the public landing page without signing in
- AND Sign in and Create account actions are visible in the page header.

#### Scenario: Returning web user

- GIVEN a visitor already has an active session
- WHEN they open the web app
- THEN they proceed directly to the authenticated app rather than being held on the public landing page.

#### Scenario: Android launch

- GIVEN the Android app is launched without an active session
- WHEN its first screen appears
- THEN it opens directly to the native login screen, not a marketing landing page.

### Requirement: Provider sign-in

Web and Android MUST allow a user to sign in with Google or GitHub through Supabase Auth when the provider is enabled and configured.

#### Scenario: Configured provider

- GIVEN a provider is enabled in Supabase Auth
- WHEN the user selects its login option
- THEN the client starts the provider OAuth flow and returns to the same app after successful authentication
- AND the resulting Supabase session is persisted by the existing client session store.

#### Scenario: Provider is unavailable

- GIVEN a provider is disabled or not configured
- WHEN the login screen is displayed
- THEN the option is not presented as an active sign-in method
- AND any failed provider response is explained without exposing backend details.

#### Scenario: Callback failure

- GIVEN the provider returns an error, invalid state or invalid callback
- WHEN the client processes the redirect
- THEN it rejects the callback, keeps the user signed out and shows a localized error.

#### Scenario: Existing account data

- GIVEN the user signs into an existing Estudio account with a provider linked to that account
- WHEN OAuth completes
- THEN the client loads the same user-owned data through the existing sync and RLS flow.

#### Scenario: Responsive login presentation

- GIVEN the login page is open on desktop or a phone
- WHEN it is displayed in light or dark theme
- THEN the branded layout remains readable, interactive controls are reachable and content is not clipped.

#### Scenario: Motion preferences

- GIVEN the user requests reduced motion or disables system animations
- WHEN the login presentation is shown
- THEN decorative animation is reduced or disabled while all login actions remain available.

#### Scenario: Existing email authentication

- GIVEN a user chooses email sign-in, signup or recovery
- WHEN the existing flow is used
- THEN its current validation, messages and behavior continue to work.
