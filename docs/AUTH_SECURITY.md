# Authentication and email security

How Estudio handles sign-up, sign-in, password recovery and the emails that go with them.

## What lives in the repo

| File | Purpose |
| --- | --- |
| `supabase/templates/*.html` | Branded emails (confirm signup, recovery, magic link, email change, invite, reauthentication) in EN / ES / PT |
| `supabase/templates/*.subject.txt` | Subject line for each email, in the same three languages |
| `supabase/config.toml` | Password minimum, email confirmations, redirect URLs and the template wiring |

SMTP credentials, OAuth providers and API keys are **not** in the repo: they are set in the
Supabase dashboard or as Edge Function secrets.

## Language of the emails

The templates choose the text with `{{ if eq .Data.lang "es" }}` (Portuguese for `pt`,
English otherwise). `Data` is the user metadata, so the web app stores the chosen language in
`user_metadata.lang`:

- on sign-up (`Sync.signUp`),
- on sign-in (`Sync.signIn`),
- every time the language changes while signed in (`Sync.setLang`).

The email is rendered when it is sent, so a link sent before changing the language keeps the
old language. That is expected.

## Deploying the templates to the hosted project

1. Open the Supabase dashboard → **Authentication → Emails**.
2. For each template, paste the subject from `supabase/templates/<name>.subject.txt` and the
   HTML from `supabase/templates/<name>.html`.
3. Keep **Confirm email** enabled and **Secure email change** (double confirmation) enabled.

With the Supabase CLI linked to the project, `supabase config push` can push the settings in
`config.toml`. Check it in a staging project first: the CLI version must support email
templates in `config.toml`.

## OAuth providers (Google / GitHub)

The web app asks Supabase which providers are enabled (`GET /auth/v1/settings`, public anon
key) and only turns a provider button into an active option when the dashboard has it on.
Disabled providers stay visible but labelled as unavailable.

1. In Google Cloud Console / GitHub Developer Settings, create an OAuth client.
2. Use `https://<project-ref>.supabase.co/auth/v1/callback` as the authorized redirect URI.
3. In Supabase → **Authentication → Providers**, enable Google / GitHub and paste the client
   ID and secret there. They are never committed to this repo.
4. Add the app origins to **Authentication → URL Configuration** (Site URL and redirect
   allow-list): `https://jdswe.github.io/estudio/` and `http://localhost:3000/**` for
   development. The web app redirects back to the page that started the flow. For Android,
   also allow `estudio://login-callback` (the scheme handled by `MainActivity`).

The web flow uses PKCE: the verifier stays in `sessionStorage`, only its SHA-256 challenge
travels in the authorize URL, and the callback exchanges the code for the session. Never log
the code, the verifier or the resulting tokens.

The Android flow uses PKCE too: the verifier is stored in the encrypted `SessionStore`, the
browser returns through the `estudio://login-callback` deep link and the verifier is deleted
as soon as the code is exchanged. The verifier is what makes a spoofed callback useless.

## Security checklist (hosted project)

- [ ] **Password policy**: minimum length 8, and *leaked password protection*
      (HaveIBeenPwned) enabled in Authentication → Settings.
- [ ] **Redirect allow-list**: Site URL `https://jdswe.github.io/estudio/`; only that origin
      (plus `http://localhost:3000/**` for development) allowed as redirect. No wildcard on
      other domains.
- [ ] **Email change**: double confirmation (old and new address) enabled.
- [ ] **SMTP sender**: a real sender on the project domain, with SPF, DKIM and DMARC records.
      Credentials only in the dashboard, never in git.
- [ ] **Rate limits**: auth requests per hour reviewed; add CAPTCHA if abuse appears.
- [ ] **Sessions**: JWT expiry and refresh-token rotation kept at the defaults unless there is
      a reason to change them.
- [ ] **Row Level Security**: every table with RLS enabled and owner-only policies
      (see issue #23).
- [ ] **Keys**: `service_role` only in server-side secrets (Edge Functions); the web and
      Android apps use the public anon key only.
- [ ] **Sign-up**: email sign-ups enabled, manual linking disabled.
- [ ] Review the redirect URLs whenever the deployment domain changes.

## Testing locally

With the Supabase CLI installed, `supabase start` runs the stack and the emails land in
Inbucket (`http://localhost:54324`). `supabase stop` shuts it down.

## One account per sign-in method (#187)

Supabase links every sign-in that shares a verified email into one auth user, and this cannot be turned off. Estudio treats each method as its own account instead:

- `public.items.space` (`email`, `google`, `github`) is part of the primary key `(user_id, space, id)`. Clients read, write and delete only the space of the method the session started with; RLS still limits every row to `auth.uid()`.
- The method is fixed at sign-in (password or email link: `email`; OAuth: its provider) and kept across refreshes. The local store and pending edits are owned by `user:space`, so switching method on a device never shows the other account's data.
- `delete-account` deletes one space: its rows, then that method's sign-in via `public.remove_sign_in_method` (service role only; clears the password for `email`). The auth user is deleted only when no method is left. The token's `amr` claim must match the space (password → email, OAuth → Google/GitHub).
- An email sign-up for an address that Google or GitHub already uses returns a user without identities; the apps explain it and point to "Forgot password" to give the email account a password.

## Database schema and row level security (#23)

- `supabase/migrations/` holds every migration applied to the project, named with the version the database recorded, so `supabase db start` rebuilds the schema from scratch. Change the schema only with a new migration file, applied with the Supabase connector or `supabase db push`, never by hand in the dashboard.
- `public.items` has RLS on. Policies exist only for `authenticated` and all check `(select auth.uid()) = user_id`; `anon` has no grants. Client roles hold only `select, insert, update, delete` (TRUNCATE would skip RLS). Limits: 16 KB per row, 20 000 rows per user, `kind` and `space` allow-lists.
- `public.remove_sign_in_method` and `public.items_limit_per_user` are `security definer` with an empty `search_path`, executable only by `service_role`.
- `supabase/tests/database/*.test.sql` (pgTAP) proves isolation between two users, anon denial, grants and constraints. CI job **Database checks** replays all migrations, runs those tests and `supabase db lint`.
- Edge functions: `bit` and `delete-account` verify the JWT; `bit` caps the request at 60 messages and 400 000 characters.
- Security advisor: the one open warning is *Leaked password protection* (Auth → Providers → Email), an account setting for the owner.

## Realtime sync (#40)

`public.items` is in the `supabase_realtime` publication. Clients (web `Live` in `web/src/core/sync.js`, Android `RealtimeSync`) join one channel per account with their access token and subscribe to `INSERT` and `UPDATE` filtered by `user_id=eq.<uid>`. Realtime checks those events against RLS with the subscriber's JWT; `anon` cannot even subscribe (no column privileges). `DELETE` events are never subscribed: they bypass RLS and filters, and the apps only soft-delete. A pushed change only triggers the normal pull, so the space filter and the conflict rule stay in one place. Web and Android tests never reach the real backend (Playwright maps `*.supabase.co` to a closed port).

## Profile photo and username (#17)

- `public.profiles` holds one row per account (user + sign-in method): the username, unique across Estudio (3 to 20 of `a-z 0-9 _`, some names reserved). RLS lets a user read and write only their own rows; anon has no access. There is no "is this name free?" function: saving is the check, and a taken name fails with `23505`, so other users' profiles are never readable.
- Photos live in the private `avatars` bucket at `<user id>/<space>.webp` (256 KB limit, WebP/JPEG/PNG). Storage policies allow read and write only inside the folder named after the caller's user id. Clients square-crop to 256 px before uploading and download with the user's token; nothing is public.
- The synced setting item carries `username` and `avatar` (`<path>#<version>`) so other devices know when to fetch a new photo.
- `delete-account` removes the account's profile row and photo, and the whole folder when the last sign-in method goes.

## Reminders when closed (#41)

- **Android** schedules reminders on the device (AlarmManager, inexact, allowed in Doze). Nothing leaves the phone. The receiver acts only on its own alarm and on system boot, clock and time-zone broadcasts.
- **Web** uses standard Web Push. `public.push_devices` stores one row per browser subscription of an account. RLS allows own rows only, endpoints must be https, and there are at most 10 per user.
- The `reminders` Edge Function creates its VAPID key pair and a random cron token on first use and stores them in `private.push_config`. The `private` schema is not exposed and clients have no usage on it; the function reaches it only through two `service_role`-only functions. No person handles the private key.
- pg_cron calls `private.tick_reminders()` every minute. It posts to the function with the cron token (checked in constant time) only when someone is subscribed. `private.reminders_sent` makes each reminder go out once and is pruned after 3 days.
- Payloads are encrypted for each browser (RFC 8291, aes128gcm; tested against the RFC's Appendix A vector) and signed with VAPID (RFC 8292). The service worker shows them as plain text and opens only in-app links.
- Signing out deletes this browser's row and unsubscribes; deleting an account removes its rows. A gone subscription (404/410) is deleted by the server.

