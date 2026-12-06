# Engineering mode for visual modeling and code

## Why

Estudio already has a web-only Student/Engineer mode, Mermaid diagram templates, Markdown notes and Excalidraw whiteboards. These tools are scattered through Files and do not provide a coherent engineering workspace; Android also lacks the web mode switch and most diagram authoring. A dedicated, cross-platform mode should connect modeling, code editing and safe exercises without replacing or fragmenting existing documents.

## What changes

- Evolve the existing Engineer mode into a workspace organized by algorithms and flow, software modeling, data modeling, UI/UX and code.
- Add the missing Student/Engineer mode selector to Android Account preferences, backed by the existing shared `setting.mode` field; keep Engineering screens consistent with Account navigation, touch feedback and transitions. Broader Android-wide parity remains tracked in #87.
- Expand diagram authoring from the current Mermaid source editor into a visual/source workflow for supported diagram types. Integrate existing whiteboards and evaluate draw.io import/export instead of creating competing board formats.
- Add a small code editor for Java, Python, C#, HTML, CSS, JavaScript and SQL. Show, per language, whether it can be edited, previewed, executed or only exported.
- Define a safe, user-initiated execution model. Do not promise a runtime until its isolation and resource limits have been validated.
- Keep Engineering documents in the existing synced `note`, `diagram` and `board` item kinds where possible; preserve their source, metadata and offline behavior across web and Android.

## Scope and phases

1. **Workspace foundation:** expose the shared Student/Engineer setting on Android, then add shared categories, templates, navigation and document capability labels; preserve the existing Student default and documents.
2. **Modeling:** improve Mermaid source/preview and add visual editing for explicitly supported types; add algorithm tracing and user-provided SQL/schema import; connect existing Excalidraw boards and evaluate draw.io interoperability.
3. **Code lab:** edit and export the seven requested languages with syntax highlighting and starter examples. HTML/CSS/JavaScript preview is enabled only with the approved sandbox design.
4. **Safe execution and parity:** add only the language runners that pass security review and resource-limit tests; bring the workspace and its stated mobile capabilities to Android.

The work must be split into reviewable implementation changes. The first implementation slice should establish the data and workspace contracts before expanding the editor or enabling execution.

## Data and compatibility

- Mermaid diagrams continue to use `kind=diagram` with `data.type` and `data.code`; Excalidraw scenes continue to use `kind=board`.
- Student/Engineer selection uses the existing synced `setting` item field `mode` (`student` or `engineer`); Android must preserve other setting fields when changing it and default missing/invalid values to `student`.
- Code documents use `kind=note`, with an explicit format/language identifier and source in the existing body field. No new top-level item kind or database migration is assumed by this proposal.
- New metadata is optional and backward-compatible. Existing clients must still display source text, and editing one document must preserve fields they do not understand.
- Titles stay in document metadata and must not be duplicated into the source body.

## Risks

- Visual editors can silently lose Mermaid constructs they do not understand; source must remain the canonical fallback and unsupported constructs must be preserved.
- User code, SQL and imported diagrams are untrusted. Rendering and execution must not access account data, arbitrary files or the network by default.
- A large editor or multiple diagram libraries could harm offline use, startup time, mobile usability, CSP and accessibility.
- New fields must survive Room/Supabase sync and older clients without destructive rewrites.
- Some requested languages may be editable/exportable without a safe in-app runtime; the UI must state that limitation rather than imply execution support.

## Out of scope

- Connecting to or scanning third-party databases, hosts or services.
- Running user code on a shared server with account credentials or unrestricted network access.
- Replacing Notes, Whiteboards or the shared sync/data model with a separate engineering-only library.
- Claiming full visual round-trip support for formats or syntax that the editor cannot preserve.
