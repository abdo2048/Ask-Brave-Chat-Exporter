# Project State

## Current published release

- **Version:** 1.5.12
- **GitHub release:** published 2026-12-12
- **Canonical script:** `Ask-Brave-Chat-Exporter.js`
- **SHA-256:** `75a6aab989312619d5b3738b8677b06d61066e4e2ba48b72cc02f4e5d4ea44e5`
- **GreasyFork:** script 561042, version 1.5.12
- **Runtime body parity:** GitHub and GreasyFork bodies are identical after removing platform-specific metadata headers.

## v1.5.13 release candidate

- **Version:** 1.5.13
- **Status:** merged into public `main`; not published and still pending release-owner approval.
- **Pull request:** [#17](https://github.com/abdo2048/Ask-Brave-Chat-Exporter/pull/17)
- **Merge commit:** `862018c63a86cb8cbfd1a34e3a33610e135126e3`
- **Integration branch:** `release/v1.5.13-integration`
- **SHA-256:** `280e3a723e6be1ae3786274c63d5c022d3854e5d3a34d23a6268a16198c2c073`
- **Changes:** opt-in `GM_download` sequencing with explicit Browser API mode prerequisites; capability diagnostics for manual fallback; Firefox page-realm capture/clipboard bridge with same-realm fallback; in-page sandboxed PDF preview with print retry on silent return; callback-aware companion downloads before PDF when supported, preserving parallel-vs-sequential semantics; PDF-first ordering when reliable download completion cannot be observed; Chrome PDF Save As filename uses the sanitized export title while the original Brave tab title is restored after each print invocation.
- **Manual verification reported:** the integrated v1.5.13 candidate on Firefox 150.0.3 / Tampermonkey 5.5.1 passed HTML + PDF with Sequential OFF, Markdown + HTML + PDF with Sequential OFF and ON, automatic preview closure after successful print, and the expected `GM_download` completion callbacks. Logs confirmed parallel Markdown/HTML completion when OFF and successful `beforeprint` entry. This is one verified browser/manager configuration, not certification of the full compatibility matrix. A follow-up Chrome + Tampermonkey test after the PDF-title correction was reported working; exact browser/manager versions and a console log were not supplied, so this records a focused PDF filename/title check rather than full Chrome compatibility certification. A separate Violentmonkey + Google Chrome test confirmed automatic sequencing with `GM_info.downloadMode: "browser"` and capability reason `browser-api-completion-callbacks`; the exact browser and manager versions were not supplied. Violentmonkey + Firefox retains the manual Continue fallback by design because its current download path does not expose native Save As closure. A separate Google Chrome + Violentmonkey test with the Browser API option disabled and Sequential ON confirmed the manual Continue fallback works; exact browser and manager versions were not supplied. The candidate logs the capability decision and fallback reason for diagnosis. Earlier private Candidate 4.3 checks also covered answer capture, Brave Copy, shopping export, both PDF profiles, and PDF printing.

## Current behavior

- Passive capture on `search.brave.com` and `safe.search.brave.com`, using a page-realm fetch bridge and XHR fallback without additional Brave requests.
- Markdown, standalone HTML, and sandboxed in-page browser print-to-PDF.
- Cited Sources are included only when the visible answer match is unambiguous.
- Shopping results are captured separately and rendered at matching answer positions.
- Sequential downloads are opt-in, default off, and persisted independently per Brave origin.
- For PDF co-exports, supported managers wait for companion downloads before printing; Sequential OFF keeps multiple companion downloads parallel, while Sequential ON serializes them.
- Version 1.5.12 uses `@grant none` and the explicit **Continue to next file** gate.
- The 1.5.13 integration candidate uses `GM_download` only when a supported manager reports Browser API mode; Violentmonkey on Firefox and Native mode retain the manual gate. The detected capability and reason are logged when relevant.
- The Firefox capture bridge uses `exportFunction` when Tampermonkey places the script in its JavaScript sandbox, and direct callbacks when the manager injects into the page realm.

## Development status

Repository consolidation is complete. The public repository is the development and product source of truth.

The 1.5.13 release candidate is merged into public `main`. The merge commit passed CI run [#75](https://github.com/abdo2048/Ask-Brave-Chat-Exporter/actions/runs/53133657428), including `npm test` and `npm run check`. Publication remains owner-controlled. Before release, complete the remaining manager/browser manual checks, prepare the GreasyFork metadata variant, and verify GitHub/GreasyFork runtime-body parity.

## Approved next work

1. Manually verify the 1.5.13 release candidate in Tampermonkey and Violentmonkey on Chrome and Firefox, recording the manager's Browser API mode and the resulting capability diagnostic.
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

Post-merge CI for `862018c63a86cb8cbfd1a34e3a33610e135126e3` passed: run [#75](https://github.com/abdo2048/Ask-Brave-Chat-Exporter/actions/runs/53133657428) completed both the offline regression suite and release-integrity check. The manual verification record above remains narrower than the full release matrix; do not treat automated tests as certification of native Save As dialogs or every installed manager/browser combination.
