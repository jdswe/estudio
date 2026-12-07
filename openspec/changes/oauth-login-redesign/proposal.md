# Google and GitHub sign-in with responsive login redesign

## Why

Estudio currently supports email and password only. The existing login experiences on web and Android also differ in layout and polish, despite the app using the same account across both clients.

## What changes

- Add a public product landing page to the web app, explaining Estudio before visitors authenticate, with Sign in and Create account actions in the header.
- Add Google and GitHub OAuth sign-in through Supabase Auth on web and Android.
- Handle provider redirects and callback errors safely, then persist the resulting Supabase session using each client's existing session flow.
- Redesign the web and Android login presentations so they feel lively and branded on desktop and phones while keeping existing email sign-in, signup and recovery.
- Use recognizable, accessible provider logos and make animation respect reduced-motion settings.
- Document provider credentials and redirect URL setup in the Supabase dashboard; no credentials enter the repository.

## Scope

The public product landing page is web-only. Android continues to open directly to its native login screen. Signed-in web users continue directly to the authenticated app. This change does not add a new identity backend or change user-owned data schemas. OAuth providers must be enabled in the hosted Supabase project before their buttons are offered as active sign-in options.

## Risks

- Web and Android callbacks must not expose access tokens in URLs, logs or analytics.
- Redirect allow-lists and Android deep links must be exact and resist callback spoofing.
- Provider setup requires dashboard credentials and cannot be validated against production until configured.
- The public landing page must not expose authenticated content or disrupt returning signed-in users.
- The responsive redesign must preserve existing email, signup and recovery flows.
