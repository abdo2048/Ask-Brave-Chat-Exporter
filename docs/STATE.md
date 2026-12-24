# Project State

## Current published release

- **Version:** 1.5.12
- **GitHub release:** published 2026-12-12
- **Canonical script:** `Ask-Brave-Chat-Exporter.js`
- **SHA-256:** `75a6aab989312619d5b3738b8677b06d61066e4e2ba48b72cc02f4e5d4ea44e5`
- **GreasyFork:** script 561042, version 1.5.12
- **Runtime body parity:** GitHub and GreasyFork bodies are identical after removing platform-specific metadata headers.

## Release candidate

- **Version:** 1.5.13
- **Status:** not published
- **Branch:** `feature/opt-in-gm-download`
- **SHA-256:** `18323af3a2b303dea3b0c35ba2e8f21e3317e8b3b55a72ca7071866024b7f2ff`
- **Change:** opt-in `GM_download` sequencing with manual fallback and non-blocking ambiguous-result diagnostics.

## Current behavior

- Passive capture on `search.brave.com` and `safe.search.brave.com`.
- Markdown, standalone HTML, and sandboxed browser print-to-PDF.
- Cited Sources are included only when the visible answer match is unambiguous.
- Shopping results are captured separately and rendered at matching answer positions.
- Sequential downloads are opt-in, default off, and persisted independently per Brave origin.
- Version 1.5.12 uses `@grant none` and the explicit **Continue to next file** gate.
- The 1.5.13 release candidate uses `GM_download` when the selected manager/browser supports reliable automatic sequencing; unsupported combinations retain the manual gate.

## Development status

Repository consolidation is complete. The public repository is the development and product source of truth.

The 1.5.13 release candidate adds opt-in automatic sequencing without changing the default native download path.

## Approved next work

1. Manually verify the 1.5.13 release candidate in Tampermonkey and Violentmonkey on Chrome and Firefox.
2. Add configurable export-title length.
3. Add filename templates using `{title}`, `{date}`, `{time}`, `{timestamp}`, and optional `{chat_id}`.
4. Reorganize the export dialog without changing existing behavior.
5. Build the Markdown-to-HTML converter as a separate project.

## Deferred

- Session-scoped bulk export.
- Full-sidebar bulk export.
- Editable metadata inside exported HTML.
- Resources `all` mode; uncited resource expansion is rejected because it adds noise and weakens source clarity.

## Verification baseline

The 1.5.13 release candidate passes the offline Node regressions in `tests/`, including the automatic-sequencing capability matrix, Blob URL cleanup, ambiguity handling, detailed failures, and fallback wiring. Browser/print tests require additional local setup described in `docs/TESTING.md`.
