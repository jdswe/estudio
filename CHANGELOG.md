# Changelog

All notable changes to this project. Format based on [Keep a Changelog](https://keepachangelog.com/), versions follow [SemVer](https://semver.org/).

## [Unreleased]

### Changed
- Android: the sign-in screen no longer shows the terms and privacy line; both policies are linked from Account, next to the app version (#224)
- Edge Functions share their CORS headers, JSON replies and bearer-token parsing (`supabase/functions/_shared/http.ts`). No visible change (#156)
- Android code is organized by feature (`feature/<name>/` with its screen and ViewModel), with shared UI in `ui/` and the app shell in `navigation/`. `ArchitectureTest` checks the layer rules on every build. No visible change (#156)
- Android features depend only on `domain` interfaces (`ItemStore`, `AuthGateway`, `ProfileGateway`, `BitGateway`, `FocusTimer`...), never on the data layer or Android services. The old shared `MainViewModel` is now one ViewModel per screen, the platform glue lives in `platform/`, and `ArchitectureTest` fails on any layer violation (no exceptions left). No visible change (#156)
- The web code is now native ES modules organized in layers (`web/src/{core,shared,features,app}`), with assets, styles and page code out of the web root. A CI check (`tools/check-layers.mjs`) blocks imports that break the layers and import cycles. No visible change (#156)
- The web app is now split into feature modules (`web/src/features/<name>/`: home, tasks, calendar, habits, focus, projects, library, bit, search, music, settings, auth) that export their views and actions; `app/` only boots, routes and dispatches. The layer check also fails when a module is missing from the offline cache list. No visible change (#156)

### Added
- Edit class diagrams visually (#102): click a class to rename it, edit its attributes and methods line by line, add or delete members, relate it to another class or delete it; click a relation to change its kind (inheritance, composition, aggregation, association, dependency, realization, links), the multiplicity at each end and its label. Generics, annotations, notes and styles stay as written.
- Edit database (ER) diagrams visually (#102): click an entity to rename it, edit its attributes as a table (type, name, PK/FK/UK), add or remove attributes, relate it to another entity or delete it; click a relationship to set the cardinality at each end (1, 0..1, 1..*, 0..*), solid or dashed line and its name. Aliases, styles and blocks the editor can't read stay as written.
- Edit sequence diagrams visually too (#102): click a participant to rename it, make it a person or a box, send a message from it or delete it; click a message to change its text, sender, receiver and arrow (call, reply, async, lost) or move it earlier or later. Notes, loops, alt/else and other lines stay as written.
- Draw flowcharts visually, not only in Mermaid code (#102). In a flowchart, switch from Code to Visual and click a box or an arrow to edit it: rename it, change its shape (box, rounded, pill, decision, circle), add the next step, connect it to another box, label an arrow or delete it; "+ Box" and the direction (top-down or left-right) are one click away. Every change is saved as Mermaid code, so the diagram still opens on Android and in older versions, and lines the visual editor doesn't handle (groups, styles, comments) are kept exactly as written. Other diagram types stay code-only for now.
- Bit welcomes you by name after you sign in, on the web and Android: "Welcome to Estudio" the first time on a device, "Welcome back" after that. It can be skipped, holds still when the system asks for less motion, and never shows on token refreshes (#86)
- Android: pick the same accent colors and backgrounds as on the web (Account → Preferences). The choice applies right away, survives restarts and follows your account to your other devices; in light mode each accent uses a darker shade so text stays readable (#85)
- Class and deadline reminders when Estudio is closed (#41). On Android they are scheduled on the phone (works offline, survives restarts); on the web, turn on "Remind me when Estudio is closed" in Settings → Notifications and the reminders arrive as notifications even with the tab closed. Lead times come from your settings, each reminder arrives once, and signing out or deleting the account stops them.
- Profile photo and unique username, on web and Android. The photo is resized on your device, stored privately (only your account can read it) and shown in the menu, header and Bit chat; the username is 3 to 20 lowercase letters, numbers or _ and no two accounts can share it. Deleting an account removes both (#17)
- The Bit conversation and the look (theme, accent, background) follow your account: sign in on another device and continue where you left off; clearing the chat on one device clears it on the others. Only the visible conversation syncs; attached files stay on the device (#36)
- Live sync: a change made on one device shows up on the others in seconds, without reloading, through Supabase Realtime. It reconnects after losing the network and catches up; on Android it runs while the app is open and the periodic sync stays as the fallback (#40)
- One-time notice about cookies and storage: Estudio keeps only what it needs to work and has no tracking, so it informs instead of asking for consent. Footer app links match the legal chips (#185)
- Delete account from Settings on web and Android: a typed confirmation word, a server function that deletes the account, its synced data and every sign-in method, then the device is cleared (#26)
- Settings (web and Android) shows how you signed in and every method linked to the account, with a note that they all open the same private account (#173)
- Public privacy policy and terms of use pages (EN/ES/PT) describing the real data flows, linked from the landing, the web sign-in and the Android sign-in (#167)
- Android class-diagram previews show each class with its members instead of ignoring the class block (#134).
- Android diagram previews also read pipe-labelled arrows (A -->|yes| B) and state aliases (state "Label" as S) (#134).
- Android's Markdown preview renders tables, ordered lists, rules and inline styles (bold, italic, code, links, strike), closer to the web.
- The web music panel can connect Spotify (PKCE) and control the current track: play/pause, previous and next, with clear states when it is not configured, there is no device or the session expired (#114).
- Bit follows the pointer with its eyes across the app, and stays still when the system asks for reduced motion (#87).
- Android lofi tracks keep their own character: swing timing, a per-track piano cutoff and a short echo, closer to the web player (#52).
- Android sign-in shows Google and GitHub with their logos when Supabase enables them, and a localized coming-soon label otherwise (#96).
- Android OAuth callbacks: the `estudio://login-callback` deep link exchanges the code with the PKCE verifier kept on the device (#96).
- Web visitors without a session see a public landing page with Sign in and Create account, while returning users go straight to the app (#96).
- Web OAuth sign-in with Google and GitHub through Supabase (PKCE), with provider availability detection and localized callback errors (#96).
- Live-radio controls stay beside the profile in the web top bar instead of floating over the workspace (#97).
- Android Files: Markdown notes render as previews, diagrams and notebooks get local visual previews, and editable source stays available without changing the shared item schema (#95).
- Android Account has a language switcher (EN / ES / PT), like the theme one (#72).
- Android can now show Excalidraw whiteboards read-only, offline, with a native Canvas renderer (#54).
- Projects on Android: project boards with their tasks, progress, task completion, create and delete (#54).
- Files on Android: folder tree, the documents of each folder and a Markdown note viewer/editor saved offline first (#54).
- Android Bit chat: same edge function as the web, with its ten tools applied on the device (tasks, events, projects, notes, folders, diagrams) and synced (#16).
- Android lofi music: generative synth player with six tracks, rain and a foreground service, next to the focus timer (#52).
- Bit greets you with a short animation when Estudio opens (web and Android); a tap or key skips it and it respects the reduced-motion setting (#46).
- Android calendar: day and week views with classes, events and free slots, synced with the web (#15).
- Android theme selector (System / Light / Dark) in Account, using the same palette as the web (#53).
- Branded authentication emails in EN / ES / PT (confirm signup, password reset, magic link, email change, invite, reauthentication), wired in `supabase/config.toml`; the web stores the language in `user_metadata.lang` (#44).
- Redesigned Android sign-in with animated Bit, language selection, account creation and password recovery (#37).
- Android Home shows upcoming weekly classes and open deadlines (#14).
- Android app 0.1.0 (Kotlin, Jetpack Compose): sign in with the web account, Home, Tasks and Habits, offline first with background sync (#8, #9, #10, #11, #13, #14)
- Android CI: unit tests, lint (warnings as errors) and a debug APK on every PR

### Fixed
- Sync no longer stalls on one item the server rejects (#243): on web and Android, if a batch upload is refused, items are sent one at a time so the rest still upload, the download always runs so other devices' changes arrive, and the sign-out dialog names the items that can't upload and why. The per-item limit rises from 16 KB, too small for notebooks, whiteboards and the Bit chat, to 1 MB, with a 100 MB total per person.
- Signing out no longer gets stuck on "changes have not synced" (#238): it waits for a sync already running, a pending change whose item is gone no longer blocks every upload, and if changes still can't upload, a dialog says how many and why (offline or the server's error) and lets you try again or sign out and discard them.
- The diagram editor's Code / Visual switch no longer squeezes its labels; on a narrow editor (phone, split view) the toolbar shows icons only and never overflows
- Android: the pomodoro breaks follow your settings like on the web: short and long break length and how many focus sessions come before a long break. They used to be fixed at 5 and 15 minutes, every 4 sessions (#12)
- Android: diagram notes are drawn by the same Mermaid engine and version as the web, bundled in the app so it works offline, for every diagram type (flowchart, sequence, class, state, ER, gantt, pie, mindmap, architecture...). Invalid syntax shows the reason and the source instead of a blank or partial drawing. Mermaid blocks inside Markdown notes are drawn too (#134)
- Turning on web reminders in a browser whose push service is off (Brave by default, some Chromium builds) now says so and how to fix it, instead of blaming the connection; the server key is sent as bytes so more browsers accept it (#209)
- Live sync on the web now connects in Chrome and Edge: the page's security policy blocked the Realtime socket, so changes only arrived with the periodic sync (#206)
- Bit no longer fails with "couldn't answer" when one AI provider is down or rejects a request: it tries the next model, then the next provider that has a key, and logs the provider's error (status and message only) so failures can be diagnosed (#38)
- The note editor shows "Saving…" while an edit waits to be written, instead of an earlier "Saved"; this also removes a flaky end-to-end test (#170)
- Android lofi: the vinyl crackle fired on half the samples and drowned the music in hiss; piano now an octave up with the same filters as the web so phone speakers can play it (#157)
- Web lofi: no burst of late notes after the tab was throttled, no pitch bend in the echo when changing track; audio checks in Playwright (#157)
- Android diagram previews also show nodes that are not connected by an arrow, and the start/end node label is translated (#134).
- Android shows the diagram source with an explanation when a Mermaid diagram cannot be drawn, instead of a silent block (#134).
- Android sign-in no longer draws the Google and GitHub buttons over the "Welcome back" title: the provider row moved inside the form column (#96).
- Android lofi is warmer and less harsh: softer piano harmonics, quieter drums, a stronger master low-pass and a sub-bass cut, with a brightness regression test (#52).
- Android's sign-in screen is more compact: the hero no longer repeats the feature list, so the form is not pushed off screen (#87).
- The note editor keeps what you typed even if the screen re-renders before the debounced save fires (#101).
- Android sign-in no longer shows Google and GitHub twice: the decorative disabled cards and their note are gone, leaving the working provider buttons (#96).
- The whiteboard keeps a visible cursor when it is driven by a pen instead of letting the canvas hide it (#55).
- Android lofi sounds cleaner: a quieter mix that no longer saturates, a gentler piano tone, filtered snare and hats, and a kick that sweeps its pitch, closer to the web player (#52).
- Android's Bit uses the same mouth curve as the web mascot (#87).
- Pen input on the web works like the mouse: a failed pointer capture no longer aborts the stroke, the canvas keeps `touch-action: none` so a pen drag is not stolen as a scroll, and the eraser end of the pen erases (#55).
- The note title lives only in the file name: opening or saving a note drops a first Markdown heading that repeats it, on web and Android (#101).
- Live radio no longer adds a second header control with the track name: the usual equalizer stays, the active station toggles off from the music panel and a Stop radio button appears there (#97).
- Sidebar links, including Music, now show the pointer cursor (#92).
- Web and Android note previews no longer repeat the file name as the first Markdown heading (#101).
- Web welcome now keeps the selected grid or dot background visible and prevents the greeting from inheriting Bit's idle state (#46).
- Android screens no longer apply a second status-bar inset on top of the app scaffold, restoring usable vertical space (#87).
- Android Bit now uses the synced preferred name in context and refreshes it during ongoing chats (#91).
- Android stays vertical on phones, whatever the device orientation is (#68).
- Android: the predictive-back preview is disabled so switching tabs and going back never draws two screens at once (#57).
- Password label now says 8 characters, matching the validation (#49).
- Sync: the database accepted only some item kinds, so a whole upload was rejected; the server now stamps `updated_at` so no device misses late uploads; the web re-uploads items the server never received (#34)
- Android keeps pending offline edits when signing out or renewing an expired session (#10).
- QA round 1 (#28): habits and settings layout on phones, larger calendar labels with two-line event titles, proper card titles, real version in Settings
- Loose helper texts replaced by a dismissible tip; secondary text larger and AA contrast in dark theme (#3)
- Lofi live player is a compact mini bar with an optional video (#24)
- Avatar initial no longer underlined (#25)

### Security
- The whole database schema is versioned in the repo and rebuilt from scratch in CI, where automated tests prove each user only reaches their own rows; client roles lost TRUNCATE (which skips row security) and other unused permissions (#23)
- Web: local data belongs to one account. Signing in with a different account drops the previous account's synced cache instead of showing or uploading it, refuses the switch while that account has unsynced edits, and signing out no longer discards unsynced edits (#172)
- Auth hardening: 8-character password minimum and a documented checklist for leaked password protection, redirect allow-list, double email change confirmation and the SMTP sender (#44).

### Changed
- Email, Google and GitHub are separate accounts with their own data, even with the same address. Deleting one account removes only its data and sign-in method; the others stay. Email sign-up for an address used by Google or GitHub explains how to set a password (#187)
- Legal links and pages match the app: footer chips and a consent line without underlines, privacy and terms pages with the app look and a clear "Back to Estudio" button, and the Estudio logo on the sign-in screen returns to the landing (#175)
- Android sign-in redesigned: one composition with a large Bit, the form anchored within thumb reach, and the same form as the web: Sign in / Create account tabs, Google and GitHub side by side (marked "In development" until enabled), "or" divider (#161)
- The rest of the Bit helpers (greeting, user name, chat line and quote) live in `web/bit.js` too, a fourteenth step of splitting `app.js` (#21).
- The web clock mode (full-screen desk clock) lives in `web/clock.js`, a thirteenth step of splitting `app.js` (#21).
- The web data queries (tasks, classes, events, sessions, habits) live in `web/queries.js`, a twelfth step of splitting `app.js` (#21), with the shared color palette in `web/util.js`.
- Android Account preferences use the app palette for the selected option and a soft icon tile instead of the default gray segmented buttons (#87).
- The web Google Calendar links and the .ics export live in `web/ics.js`, an eleventh step of splitting `app.js` (#21).
- The web Bit mascot, its moods, welcome and pointer gaze live in `web/bit.js`, a tenth step of splitting `app.js` (#21).
- The web music player and panel live in `web/music.js`, a ninth step of splitting `app.js` (#21), and the shared HTML escaper moved to `web/util.js`.
- The web pomodoro timer lives in `web/timer.js`, an eighth step of splitting `app.js` (#21).
- Android tab switches fade and slide softly instead of jumping instantly (#87).
- The web Supabase account and sync layer lives in `web/sync.js`, a seventh step of splitting `app.js` (#21).
- The web landing uses the same violet, blue and pink glow as the sign-in panel, so it no longer looks flat in dark mode (#96).
- Web: the public landing has a footer with privacy, terms and cookies notes, a tidier header and a scrollable sign-in screen with a link back to the landing (#96).
- Android now stops lofi playback and resets the focus timer after a successful sign-out (#89).
- Documented the framework-free modular JavaScript decision, including web state, hash routing and testing strategy (#80).
- Android Account now has a redesigned profile header with selectable, synced cover gradients, grouped preferences and clearer sync/sign-out actions (#87).
- Android login screen and Bit welcome card now use the same subtle square-grid backdrop as the signed-in app (#87).
- Android Home has a more vivid greeting card, and the lofi player uses clear playback controls; timer alerts now have separate channels and the music player integrates with Android media controls (#87).
- Android screens now share a static, low-contrast grid and violet glow; the lofi synth's noise is centered and chord/bass notes sustain more naturally (#87).
- Android bottom navigation now sits transparently over the shared backdrop, with the active purple indicator matching the app palette (#87).
- Android opens directly on a compact, responsive sign-in screen with a softened gradient, clearer language and account selectors, and more legible form controls; Google and GitHub are clearly marked unavailable until OAuth is configured (#87, #96).
- Web sign-in has a compact, branded responsive card and disabled Google/GitHub options with clear development labels; the explanatory availability note is removed (#96).
- Removed the dead AI provider switcher (`ai-swap`, `set-ai`, `es.ai`); Bit always uses Groq (#39).
- The web sound effects and notifications live in `web/sound.js`, a sixth step of splitting `app.js` (#21).
- The web local store, settings and defaults live in `web/store.js`, a fifth step of splitting `app.js` (#21).
- The web toast, modal and confirm dialog helpers live in `web/ui.js` (#21).
- The web theme helpers live in `web/theme.js`, a fourth step of splitting `app.js` (#21).
- The web icon set lives in `web/icons.js`, a third step of splitting `app.js` (#21).
- The web date and time helpers live in `web/util.js`, a second step of splitting `app.js` (#21).
- The web Markdown renderer lives in its own module (`web/md.js`) as a first step of splitting `app.js` (#21).
- Web end-to-end smoke tests with Playwright (routes at three widths, CRUD, pomodoro, Ctrl+K, XSS seeds) running in CI (#29).
- Bit is told the name you set in the profile, and the profile field now asks how Bit should call you (#18).
- Repository reorganized as a monorepo: `web/`, `android/`, `supabase/`, `docs/`
- Web deployed to GitHub Pages by a GitHub Actions workflow
- CI: JavaScript checks and secret scanning on every pull request

### Removed
- `tests/node_modules` is no longer committed; finished OpenSpec changes are archived into `openspec/specs/` (#155)

## [6.3.0] - 2026-12-04
### Fixed
- Native browser pop-ups replaced with an in-app confirmation dialog (#1)

## [6.2.0] - 2026-12-04
### Added
- Home: daily progress gauge, stat tiles and *Ask Bit* card
- Collapsible sidebar (Ctrl+B)
- Bit follow-up suggestions after each answer
- New empty states

## [6.1.0] - 2026-12-04
### Added
- Global search and command palette (Ctrl/Cmd+K)
- Settings with side menu
### Changed
- Light theme refresh; clock mode hidden

## [6.0.0] - 2026-12-04
### Added
- Handwriting notebooks (pen, highlighter, eraser, undo/redo, PDF export)
- Bit tools for folders, diagrams and notes
- Markdown tables, callouts, flashcards; .md and PDF export; full-screen editor
### Changed
- Bit uses Groq's free plan only

## [5.x] - 2026-12-04
- Bit chat, study notes, diagrams (UML, ER, use cases), Student/Engineer mode, Files
- Professional redesign with login-first flow

## [1.0.0 – 4.x]
- Pomodoro, tasks, class schedule, habits, clock mode, lofi music, translations (en / es / pt)
