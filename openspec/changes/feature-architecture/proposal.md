# Change: feature-architecture

## Why
The web client has a ~1,900-line `app.js` and globals in a fixed script order. Android keeps all ViewModels in one file and one ~450-line Repository. Features can't be changed in isolation, and nothing enforces boundaries. See `docs/adr/0001-feature-layered-architecture.md` (#156).

## What changes
- The web moves to native ES modules under `web/src/{app,features,shared,core}`, and `app.js` is split into one folder per feature.
- Android moves to `app/`, `core/{domain,data,ui}` and `feature/<name>/`, with one ViewModel per file and repository interfaces in the domain.
- Supabase functions share `_shared/`.
- CI checks the layer rules on both platforms.
- No behavior change. Each step is its own PR with every check green.

## Impact
- Affected: all of `web/`, `android/app/src/main`, `supabase/functions`, CI, docs.
- Specs: new capability `architecture`.
