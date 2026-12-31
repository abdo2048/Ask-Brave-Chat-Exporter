# Changelog

Public release history.

## v1.5.13 (integration candidate; not published)

- **Clearer download controls.** The export dialog uses the action-oriented label “Download files one at a time” and keeps manager requirements and PDF-specific behavior in a collapsed compatibility disclosure.
- **Opt-in automatic sequential downloads.** When a supported manager reports Browser API mode, selected Markdown and HTML files use `GM_download` completion callbacks. Use Browser API mode in Tampermonkey; in Violentmonkey, enable **Settings | Backup → Use browser download API** and grant downloads permission on Chromium. The option remains off by default and is remembered per Brave origin.
- **Manual fallback preserved.** Native download mode, unverified manager/browser combinations, and Violentmonkey on Firefox retain the explicit Continue to next file step because they cannot reliably signal when Save As finishes; the exporter does not infer closure from arbitrary delays.
- **Ambiguous download handling.** A bare Tampermonkey/Chromium `not_succeeded` result is non-blocking and recorded in diagnostics; it is not treated as confirmed cancellation. Detailed failures remain fatal.
- **Firefox page-realm bridge.** Uses the Tampermonkey JavaScript sandbox and exported page callbacks where required, with direct page-context callbacks for managers that inject into the page. The stream remains passively observed with `ReadableStream.tee()`.
- **Safer clipboard capture.** Leaves `Clipboard.write()` untouched, captures primitive `writeText()` values, preserves the page-realm Promise contract, and suppresses native writes for exporter-generated synthetic Copy clicks.
- **In-page PDF preview.** Replaces the Firefox `about:blank` popup with a sandboxed `srcdoc` iframe overlay. The overlay closes after a print attempt enters the print algorithm; if the browser silently skips printing, it remains available with an explicit retry control. The native PDF Save As suggestion uses the sanitized export title, then restores Brave's original tab title.
- **Safe PDF co-export ordering.** When a supported userscript manager exposes reliable download-completion callbacks, companion downloads complete before native PDF printing. With Sequential OFF, multiple companion downloads retain parallel behavior and PDF waits for all of them; with Sequential ON, they complete one at a time. When completion callbacks are unavailable, PDF prints first and ordinary downloads start afterward.
- **Strict Sources matching retained.** Captured citations continue to require exact normalized question/answer matching and unambiguous citation signatures. Shopping data remains separate from formal Sources.

## v1.5.12

- **Remember Sequential downloads per host.** The setting starts unchecked the first time on each Brave Search host and then remembers checked/unchecked choices separately on `search.brave.com` and `safe.search.brave.com`.
- **Keep the explicit handoff.** When Markdown and HTML are both selected and sequential mode is on, the first file starts and the next starts only after the user clicks **Continue to next file**. The release keeps `@grant none`; it does not infer native Save As dialog closure. PDF remains on the existing print-preview path.
- **Regression coverage.** Firefox fixture tests cover first-use-off behavior, per-host persistence, both download orders, and the explicit Continue gate. Native Save As and installed userscript-manager behavior are not certified by these tests.

## v1.5.11

- **Preserve raw question text.** Keep meaningful newlines, tabs, and indentation in exported questions. Remove Brave's expand/collapse controls structurally from a clone so user-written phrases such as “Show more” are retained.
- **PDF preview reliability.** Clear the preview load timer after the preview document is validated and before font readiness / browser printing, avoiding a stale load-timeout warning during a long print-dialog wait.
- **Reading PDF table pagination.** Keep compact heading/table groups with 1–8 body rows together when they fit; larger and oversized tables remain fragmentable with repeated headers.
- **Reading Contents inset.** Add a restrained top/side gutter to the printed Contents title and question rows. Print-friendly and downloaded-HTML print styles remain unchanged.
- **Update delivery.** Bump the script version so userscript managers can offer v1.5.11 to existing installs.

## v1.5.10

- **Search-to-Ask continuity.** Matches all paths on standard Brave Search and Safe Search so the userscript starts before in-page navigation from results into Ask. The Export button may appear on search-result pages before Ask opens; this is intentional.
- **Update delivery.** Bumps the script version so userscript managers can offer this fix to existing installs.

## v1.5.9

- **More reliable answer and source matching.** Exports the answer currently shown, including after regeneration; cited Sources are included only when the match is clear.
- **Flexible exports and PDF profiles.** Select Markdown, HTML, and/or PDF together. Reading and Print-friendly profiles have distinct print layouts, and PDF output includes a clickable Contents page.
- **Brave shopping results.** Eligible results are placed with their associated answers in Markdown, HTML, and Reading PDF. The three-column layout is not a product-count limit. Results remain separate from formal Sources; retailer pages are not scraped, and prices may be cached.
- **Cleaner Markdown.** Shopping tables are followed by one blank line before the next heading or sentence.
- **Safer, broader compatibility.** Adds Safe Search, recognizes the supplied Copy-button labels across 49 display-language entries, and pins Marked to 15.0.12.
- **Interface and print refinements.** Includes saved theme and type controls, improved table and Contents handling, and clearer export-method guidance.

## v1.5.2

- Added per-answer Sources to Markdown and HTML exports.
- Added Auto / API / Clipboard capture choices, persistent font-size controls, and a Sources-in-print setting.
- Added table copy actions and improved print pagination, table layout, and Firefox clipboard capture.
- Improved Brave stream parsing and rendering of entity text and callout questions.

## v1.2 (2025-12)

- Initial release: Markdown and HTML export using Brave's Copy controls.
