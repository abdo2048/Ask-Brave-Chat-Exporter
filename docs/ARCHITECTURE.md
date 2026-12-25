# Architecture

## Overview

Ask Brave Chat Exporter is a single-page userscript with four major responsibilities:

1. Install capture hooks at document start.
2. Passively observe Ask Brave stream, state, and shopping responses.
3. Build a conversation from the visible page and verified captured data.
4. Render Markdown, standalone HTML, or a sandboxed PDF preview.

The released script remains one IIFE. Avoid a large modular rewrite unless it is separately justified.

## Code map

| Area | Main symbols |
|---|---|
| Metadata and configuration | Userscript header, `CONFIG`, preference helpers |
| Early installation | `abxInstallButtonGuard()`, `init()` |
| Capture | `window.fetch` / XHR wrappers, `abxHandleEvent()` |
| Conversation store | `window.__braveExporterData`, `__ABX.convs` |
| Visible conversation | `abxBuildVisibleConversation()`, matching helpers |
| Clipboard fallback | `clickAndCapture()`, clipboard-write tap |
| Export dialog | `showExportDialog()`, dialog CSS, naming preview |
| Markdown | `generateMarkdown()` |
| HTML | `generateHTML()`, `buildPrintCSS()`, TOC helpers, metadata editor |
| PDF | `printHTMLInPopup()` |
| Export naming | `buildExportFilename()`, `sanitizeFilename()`, date/time formatters |
| Downloads | `downloadFile()`, sequential-download helpers |
| Diagnostics | `abxBeginExportDiagnostics()`, local report dialog |

## Capture flow

1. Brave requests `/api/tap/v1/stream` or conversation state.
2. The wrapper observes the response without changing what the page receives.
3. NDJSON events are keyed by conversation ID and turn index.
4. Answer text, citations, inline entities, shopping augmentations, and resource metadata are retained in page memory.
5. At export time, visible questions and answers are read from the DOM.
6. Captured answer text is used only when it matches the visible answer unambiguously.
7. Sources are attached only for the matched answer version.

## Export flow

1. `showExportDialog()` collects title, title length, filename template, formats, PDF profile, capture mode, fonts, print options, and download preference.
2. `startExport()` builds the visible conversation and computes export date/time once.
3. The selected generators produce Markdown and/or HTML.
4. Markdown and HTML filenames are expanded from the template and sanitized after expansion.
5. Markdown and HTML use browser download behavior.
6. Downloaded HTML includes a local metadata editor; PDF output omits it.
7. PDF uses a sandboxed preview and the browser print dialog.
8. Sequential mode controls whether a later file starts immediately, after a manager callback, or after explicit Continue.

## Preference model

- Preferences are stored in page-origin `localStorage`.
- Sequential-download state is independent for `search.brave.com` and `safe.search.brave.com`.
- Title length and filename template are stored per Brave origin.
- Existing defaults must remain stable unless a release intentionally changes them.

## Publication variants

The runtime body is shared. Publication metadata differs:

- GitHub uses update/download URLs and the jsDelivr Marked dependency.
- GreasyFork uses its hosted Marked dependency and platform-managed update metadata.

See `docs/RELEASE.md`.
