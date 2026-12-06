# Tasks

- [x] Confirm Supabase provider settings, existing redirect allow-list and current client session handling.
- [ ] Design the web product landing and responsive web/Android login direction, including motion and accessibility behavior.
- [x] Add a public web landing page with Sign in and Create account actions; keep signed-in users routed directly into the app and Android login-first.
- [x] Add web OAuth initiation, callback handling and session persistence for enabled providers.
- [ ] Add Android OAuth initiation, verified deep-link callback handling and session persistence for enabled providers.
- [ ] Add provider availability handling, provider logos, localized loading/error states and safe fallback when a provider is disabled.
- [ ] Preserve email sign-in, account creation and recovery; test them alongside OAuth callbacks.
- [ ] Document exact Google/GitHub and Supabase redirect configuration without committing credentials.
- [ ] Add focused auth-flow tests and run web and Android suites; verify callback flows in a configured staging project.
