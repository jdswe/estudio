# Security policy

## Reporting a vulnerability

Please report privately through [GitHub security advisories](https://github.com/jdswe/estudio/security/advisories/new). Do not open a public issue.

## Security model

- **Authentication:** Supabase Auth (email + password). Sessions are JWTs; the refresh token is stored on the device (localStorage on web, encrypted storage on Android).
- **Authorization:** every row in `public.items` belongs to a user. Row Level Security policies only allow `auth.uid() = user_id` for select, insert, update and delete.
- **Public client keys:** `web/config.js` holds the Supabase URL and the *publishable* key. They are public by design; RLS is what protects the data. Never commit a `service_role` or secret key.
- **AI keys:** the Groq key lives only as a Supabase Edge Function secret (`GROQ_API_KEY`). Clients call the `bit` function with the user's JWT; the function verifies it.
- **Content:** user content is escaped before it is inserted as HTML; Markdown is rendered by a restricted in-house renderer (no raw HTML).
- **Secret scanning:** CI runs gitleaks on every push and pull request.

## Supported versions

Only the latest version on `main` (web) and the latest Android release receive fixes.
