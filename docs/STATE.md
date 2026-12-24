# Project State

## Current release

- **Version:** 1.5.12
- **GitHub release:** published 2026-12-12
- **Canonical script:** `Ask-Brave-Chat-Exporter.js`
- **SHA-256:** `75a6aab989312619d5b3738b8677b06d61066e4e2ba48b72cc02f4e5d4ea44e5`
- **GreasyFork:** script 561042, version 1.5.12
- **Runtime body parity:** GitHub and GreasyFork bodies are identical after removing platform-specific metadata headers.

## Current behavior

- Passive capture on `search.brave.com` and `safe.search.brave.com`.
- Markdown, standalone HTML, and sandboxed browser print-to-PDF.
- Cited Sources are included only when the visible answer match is unambiguous.
- Shopping results are captured separately and rendered at matching answer positions.
- Sequential downloads are opt-in, default off, and persisted independently per Brave origin.
- The current release uses `@grant none` and the explicit **Continue to next file** gate.

## Development status

Repository consolidation is in progress. The public repository is becoming the sole development and product source of truth.

No userscript behavior has changed in the consolidation stage.

## Approved next work

1. Integrate opt-in `GM_download` sequencing into the single published script.
2. Preserve native behavior when sequencing is disabled and manual fallback where automatic sequencing is unsupported.
3. Add configurable export-title length.
4. Add filename templates using `{title}`, `{date}`, `{time}`, `{timestamp}`, and optional `{chat_id}`.
5. Reorganize the export dialog without changing existing behavior.
6. Build the Markdown-to-HTML converter as a separate project.

## Deferred

- Session-scoped bulk export.
- Full-sidebar bulk export.
- Editable metadata inside exported HTML.
- Resources `all` mode; uncited resource expansion is rejected because it adds noise and weakens source clarity.

## Verification baseline

The v1.5.12 script passes the offline Node regressions in `tests/`. Browser/print tests require additional local setup described in `docs/TESTING.md`.
