# Ask Brave Chat Exporter — Technical Overview

This note documents the v1.5.13 integration candidate. The published v1.5.12 release remains unchanged until the candidate is approved and published.

## Where it runs

The script runs at `document-start` on all pages of the two supported Brave Search hosts so it is active before Brave's same-document navigation from search results into Ask:

- `https://search.brave.com/*`
- `https://safe.search.brave.com/*`

The Export button is also visible on search pages. Export uses the Ask conversation currently shown in the open tab. The userscript observes relevant data Brave already requests in that tab and uses Brave's own Copy controls when preparing an export. It does not submit additional conversation requests to a separate service.

## Capturing and matching conversation content

Ask Brave's answer stream is newline-delimited JSON. The script observes relevant `fetch` and `XMLHttpRequest` responses without changing the response consumed by the page, then keeps captured turns and citations in page memory.

Questions are read from the visible page and exported as raw content, preserving meaningful line breaks, tabs, and indentation. Brave's expand/collapse UI is removed structurally from a clone; the source page and user-authored phrases that happen to resemble control labels are left intact. Normalized question text is used only for conversation identity and matching—not as the exported question body.

At export time, the script uses Brave's Copy controls to obtain each visible answer. A captured answer and its cited Sources are used only when they can be matched clearly to the same question and visible answer. This handles regenerated answers without attaching citations from a different version. When matches are ambiguous, the exporter avoids adding uncertain Sources. Auto, API only, and Clipboard only provide different choices for how answer text is collected.

## Shopping results

The script passively observes matching shopping results returned by Brave and associates eligible results with their answer positions. Results are rendered separately from formal Sources in Markdown, HTML, and the Reading PDF profile.

The three-column presentation is a layout, not a three-product limit. The exporter applies its URL and nested-offer exclusions, does not visit or scrape retailer pages, and does not verify prices. Prices are reported by Brave and may be cached.

## Export formats and print behavior

The exporter can produce Markdown, standalone HTML, and a browser print-to-PDF preview. Selected formats can be generated together. PDF offers Reading and Print-friendly profiles, with different treatment of Sources, shopping cards, type scale, and page styling. The Contents page and its links are generated from the exported sections.

The two PDF profiles use a sandboxed browser print preview. After validating the preview document, the script clears its load timer before waiting for fonts and starting the browser print flow. This prevents a long native print wait from being mistaken for an unfinished preview load.

Reading PDF adds a top/side inset to its printed Contents page and keeps eligible compact heading/table groups with 1–8 body rows together when they fit. Larger and oversized tables can still fragment across pages with repeated headers. Print-friendly PDF and downloaded-HTML print styling remain separate.

Theme, typography, format, print, and export preferences are saved locally. **Sequential downloads** is off on first use and its checked/unchecked choice is saved per page origin, so `search.brave.com` and `safe.search.brave.com` remember separate values. The published v1.5.12 artifact retains `@grant none`; the unpublished v1.5.13 integration candidate adds `GM_download`, `GM_info`, `unsafeWindow`, and manager-specific page-realm metadata.

Automatic sequencing uses `GM_download` only when a supported manager reports Browser API mode. In Tampermonkey, select **Browser API**. In Violentmonkey, enable **Settings → Advanced → Use browser download API** and grant the downloads permission; this is supported on Chromium. Violentmonkey on Firefox uses an in-tab download route and therefore keeps the manual **Continue to next file** step even if Browser API is selected. Native mode and unverified manager/browser combinations also use the manual gate; the exporter does not guess completion from delays. For PDF co-exports with reliable callbacks, companion downloads finish before native printing. OFF starts multiple companion downloads in parallel and waits for all callbacks; ON starts them one at a time. When callbacks are unavailable, PDF printing runs first, then ordinary downloads follow the selected setting. No PDF-specific confirmation popup is added.

PDF uses a sandboxed in-page `srcdoc` iframe and the browser's native print dialog. The frame and document are focused before printing, and the exporter waits for the preview to render before invoking print. If the browser returns without entering the print algorithm, the preview stays open and exposes an explicit retry control. Marked is pinned to version 15.0.12 and Highlight.js to 11.11.1.

## Privacy and safety notes

- The userscript runs across the two supported Brave Search hosts in the current tab so it can follow in-page navigation into Ask. It exports the Ask conversation currently shown and does not crawl other tabs.
- Captured response data stays in the current page session; the script does not send it to a separate service.
- Shopping data comes from Brave's existing page responses. Retailer pages are not contacted for price verification.
- Standalone downloaded HTML is **not sanitized**. Treat it as untrusted when the conversation content is untrusted. The sandboxed PDF preview's Content Security Policy does not protect a separately downloaded HTML file.
- Greasemonkey is unsupported. Tampermonkey and Violentmonkey are intended targets; browser/manager/version combinations are not all independently certified. Manual verification before the v1.5.10 metadata bump covered Search-to-Ask on both supported hosts. A native Reading table/Contents check was also reported in Firefox 150.0.3/Tampermonkey 5.5.0; this is one configuration, not a complete browser/manager matrix.
- PDF appearance, text selection, and print colors can vary with browser versions and print-dialog settings.

## Declared script dependencies

The userscript metadata declares pinned CDN dependencies for Marked 15.0.12 and Highlight.js 11.11.1. These libraries are used for Markdown rendering and syntax highlighting. Pinning the versions avoids a floating dependency version; it does not sanitize exported HTML.
