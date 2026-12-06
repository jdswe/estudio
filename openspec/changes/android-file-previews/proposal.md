# Android Files previews

## Why

Android Files currently turns diagram source and notebook data into plain text, while the web app renders diagrams, notebook pages and Markdown previews. This makes synced study material harder to use on a phone.

## What changes

- Add explicit Edit and Preview modes for supported Android file types.
- Keep Markdown source editable and render its existing preview syntax in read mode.
- Render supported diagram content visually while retaining the original source for editing.
- Display notebook pages as drawings rather than serialized data; keep existing whiteboard rendering.
- Preserve offline-first storage and avoid changing the shared item schema.

## Scope

This change covers `note`, `diagram`, `notebook` and `board` items already listed in Android Files. It does not add import support for arbitrary binary formats. Unsupported or malformed content must retain a readable source fallback.

## Risks

- Diagram and notebook data are user-generated JSON/text and must be validated before rendering.
- Preview mode must not overwrite unsaved editor state or mutate synced data.
- Rendering must remain available for locally stored content without requiring a network connection.
