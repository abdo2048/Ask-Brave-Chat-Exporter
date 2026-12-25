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
- **Branch:** `feature/title-and-filename-templates`
- **SHA-256:** `ba1b24a514870230589ff1adc6e23dfcf1dee4c81dfc8d416721f53d98729bb3`
- **Change:** opt-in `GM_download` sequencing, export naming controls, editable HTML metadata, and presentation-only options-panel cleanup.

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

The 1.5.13 release candidate adds opt-in automatic sequencing, export naming controls, editable HTML metadata, and a presentation-only options-panel cleanup.

## Approved next work

1. Manually verify the final 1.5.13 release candidate, including filename templates and title length.
2. Build the Markdown-to-HTML converter as a separate project.

## Deferred

- Session-scoped bulk export.
- Full-sidebar bulk export.
- Resources `all` mode; uncited resource expansion is rejected because it adds noise and weakens source clarity.

## Verification baseline

The 1.5.13 release candidate passes the offline Node regressions in `tests/`, including automatic sequencing, filename templates, title truncation, Blob URL cleanup, ambiguity diagnostics, detailed failures, and fallback wiring. Browser/print tests require additional local setup described in `docs/TESTING.md`.
