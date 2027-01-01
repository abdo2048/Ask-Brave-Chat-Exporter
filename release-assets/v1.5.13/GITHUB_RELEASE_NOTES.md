# GitHub release notes — v1.5.13

## What's changed

### Manager-aware sequential downloads
- Sequential downloads remain optional and off by default.
- When a supported userscript manager reports Browser API mode, the exporter uses download-completion callbacks for automatic sequencing.
- In Tampermonkey, select **Browser API**. In Violentmonkey on Chromium, enable **Settings | Backup → Use browser download API** and grant the downloads permission.
- Native download mode and Violentmonkey on Firefox retain the explicit **Continue to next file** fallback. The exporter does not guess that a native Save As dialog has closed based on a timer.

### PDF co-export ordering and preview
- With reliable completion callbacks, Markdown/HTML companion downloads finish before PDF printing. Sequential OFF starts multiple companion downloads in parallel and waits for them all; Sequential ON runs them one at a time.
- When reliable callbacks are unavailable, PDF printing starts first and ordinary companion downloads follow after the print call returns. The selected sequential setting still governs companion-download handoff.
- The in-page sandboxed PDF preview closes after the print flow is entered and remains available with a retry control if the browser silently skips printing.
- The suggested PDF filename uses the sanitized export title, and the original Brave tab title is restored.

### Capture and interface
- Adds the Firefox page-realm capture/clipboard bridge while preserving passive observation of Brave's own requests.
- Clarifies the export dialog wording with **Download files one at a time** and moves manager setup/PDF behavior into a collapsed compatibility disclosure.
- Retains strict answer/Sources matching and keeps shopping results separate from formal Sources.

## Compatibility and verification
- Intended userscript managers: Tampermonkey and Violentmonkey. Greasemonkey is unsupported.
- Automatic sequencing requires a supported Browser API completion path. Violentmonkey on Firefox and Native download mode intentionally use the manual Continue fallback.
- Reported manual verification covers Chrome 159.0.8154.113 with Tampermonkey 5.5.1 and Violentmonkey 2.50.0, and Firefox 150.0.3 with Tampermonkey 5.5.1 and Violentmonkey Beta 2.50.8. These reports apply to the listed configurations and are not a guarantee for every browser/manager version.
- Post-merge GitHub Actions run #75 passed `npm test` and `npm run check`.
