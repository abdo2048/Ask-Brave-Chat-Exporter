# Invariants

Every change must preserve these rules unless a superseding decision is recorded.

## Execution

- The userscript runs at `@run-at document-start`.
- Capture wrappers must install before Brave's application bundle.
- Early code must tolerate missing `document.head`, `document.body`, and `document.documentElement`.
- Optional UI setup must not prevent the Export button from appearing.
- No uncaught error may escape the top-level userscript IIFE.

## Capture and correctness

- Capture is passive: observe requests and responses the page already made.
- Never read the clipboard; observe Brave's clipboard writes.
- Split the NDJSON stream on `\n`.
- Key captured events by the conversation ID derived from the stream URL.
- Use `ReadableStream.tee()` rather than `Response.clone()` for streaming responses.
- Preserve raw question content in exports; normalize only for identity and matching.
- Attach Sources only when the visible answer matches captured answer text unambiguously.
- Conflicting or ambiguous citation sets fail closed.
- Never silently discard captured data that cannot be matched.

## Sources and shopping

- Formal Sources means cited URLs associated with the selected answer version.
- Do not add uncited retrieval/RAG resources to exports.
- Do not add `none` / `cited` / `all` resource modes.
- Shopping results remain separate from formal Sources.
- Do not scrape retailer pages or imply that prices are live-verified.

## Export behavior

- Markdown, HTML, and PDF must represent the same selected conversation.
- HTML must work in light and dark themes and on mobile widths.
- Every internal Contents link must resolve to a unique ID.
- Long tables must remain fragmentable with repeated headers.
- Reading and Print-friendly PDF profiles remain distinct.
- Downloaded HTML retains its own Ctrl+P stylesheet.
- Standalone exported HTML remains unsanitized by deliberate project decision; preserve the warning.

## Downloads

- One published userscript is maintained.
- Sequential downloads are opt-in and default off on first use.
- Checked/unchecked state is persisted independently per Brave origin.
- When disabled, preserve native browser download behavior.
- Automatic sequencing may be used only where the manager/browser combination provides reliable completion semantics.
- Use the explicit Continue fallback where automatic sequencing is unsupported.
- Treat bare Tampermonkey/Chromium `not_succeeded` as ambiguous and non-blocking; record it in diagnostics and do not report it as confirmed cancellation.
- Do not infer native Save As closure from arbitrary delays.

## Code comments

- Comments describe current behavior, invariants, and non-obvious reasons.
- Comments do not narrate experimental versions, previous bugs, debugging sessions, or test iterations.
- Comments are updated or removed in the same change as the code they describe.
- Comments use concise, impersonal language consistent with the public documentation.

## Export naming

- `{title}` means the final user-editable export title.
- Supported filename variables are `{title}`, `{date}`, `{time}`, `{timestamp}`, and optional `{chat_id}`.
- Date and time are computed once per export using local time.
- Missing `{chat_id}` values are omitted cleanly; temporary live-conversation keys are never exposed as chat IDs.
- Filename sanitization runs after variable expansion.
- Do not offer `{create_time}` or `{update_time}` without reliable Brave data.
- Cancelling one file may skip that file and continue; genuine failures must remain visible.

## Design

- Preserve the Slate/Indigo palette, Nord code surfaces, typography scale, and component rules in `docs/DESIGN.md`.
- Do not introduce a broad redesign as part of a bug fix.
- Preserve keyboard focus, accessible names, and reduced-motion behavior.
- Keep the mobile Export control anchored to the Ask composer and visible viewport.

## Release integrity

- The root `Ask-Brave-Chat-Exporter.js` file is the stable GitHub update target.
- GitHub and GreasyFork runtime bodies must match exactly after metadata removal.
- Platform-specific metadata differences are intentional and documented in `docs/RELEASE.md`.
- Never overwrite a published release artifact in place.
- Bump `@version` for user-visible changes.
- Do not claim native browser or installed-manager coverage from mocked tests.
