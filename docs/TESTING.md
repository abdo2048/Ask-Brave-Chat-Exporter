# Testing

## Quick checks

Run from the repository root:

```bash
npm install
npm test
npm run check
```

`npm install` is only needed to create the local lockfile/package metadata; the current test suite has no runtime dependencies.

## Offline Node regressions

| Test | Coverage |
|---|---|
| `test_copy_labels.mjs` | Metadata, supported hosts, localized Copy labels, pinned Marked version |
| `test_question_text.mjs` | Raw multiline questions, UI-control removal, clone safety, matching normalization |
| `test_visible_answers.mjs` | Visible/regenerated answer selection and unambiguous Sources attachment |
| `test_shopping_diagnostics.mjs` | Passive shopping capture, signed association, rendering, diagnostics privacy |
| `test_auto_sequential.mjs` | Manager/browser/Browser API capability matrix, Violentmonkey Firefox fallback reason, Blob URL cleanup, cancellation, ambiguity, failures, and fallback wiring |
| `test_pdf_preview_timeout.mjs` | In-page preview timeout cleanup, automatic print handoff, and silent-return retry fallback |
| `test_export_pdf_handoff.mjs` | PDF co-export ordering, parallel-vs-sequential companion downloads, print-first fallback without callbacks, and unchanged non-PDF downloads |

These tests use synthetic state. They do not prove live Brave capture, installed-manager behavior, or native dialogs.

## Browser and print tests

Browser tests require Playwright or Selenium plus local pinned Marked and Highlight.js assets. Add them incrementally as the public development environment is expanded.

When changing DOM, layout, capture, or print behavior, run the relevant browser test and record:

- Browser and version.
- Automation tool and version.
- Test fixture.
- Exact command.
- Result.
- Limitations.

## Manual verification

Native behavior still requires manual testing:

- Tampermonkey + Chrome.
- Tampermonkey + Firefox.
- Violentmonkey + Chromium with **Use browser download API** enabled and downloads permission granted.
- Violentmonkey + Chromium with the Browser API option disabled (manual fallback).
- Violentmonkey + Firefox fallback, including when Browser API is selected.
- Save As cancellation and continuation.
- Browser print-to-PDF with HTML/Markdown co-exports and sequential downloads both enabled and disabled. With callbacks supported, Sequential OFF starts multiple companion downloads in parallel but waits for all before print; Sequential ON completes them one at a time before print. Without callbacks, PDF prints first, then the normal download behavior follows the setting.
- Mobile keyboard/viewport behavior on a physical device when relevant.

**Manual verification reported for the integrated v1.5.13 candidate:** Firefox 150.0.3 with Tampermonkey 5.5.1. HTML + PDF with Sequential OFF, Markdown + HTML + PDF with Sequential OFF and ON, and automatic preview closure after successful printing were reported working. Console logs confirmed successful `GM_download` callbacks, parallel Markdown/HTML completion when OFF, and native `beforeprint` entry. Earlier private Candidate 4.3 checks also covered answer capture, Brave Copy, shopping results, both PDF profiles, and PDF printing. This report verifies one browser/manager combination. A separate follow-up test of the PDF filename/title correction was reported working in Chrome + Tampermonkey, but the browser/manager versions and console log were not supplied; treat this as a focused PDF-path check, not full Chrome compatibility certification. A subsequent Violentmonkey + Google Chrome test confirmed automatic sequencing with `downloadMode: "browser"` and `supported: true`. Violentmonkey + Firefox deliberately retains the manual Continue handoff: its current Firefox implementation routes downloads through a tab-based anchor path and does not expose Save As closure to the userscript. A separate Google Chrome + Violentmonkey test with **Use browser download API** disabled and Sequential ON confirmed the manual Continue fallback works; exact browser and manager versions were not supplied. The Violentmonkey setting is located at **Settings → Backup → Use browser download API**.

The page bridge uses manager-specific metadata: Tampermonkey's `@sandbox JavaScript` for the Firefox userscript world, and Violentmonkey's `@inject-into page` for direct page-world injection. Verify the selected manager actually injects into the page realm when `exportFunction` is unavailable.

For download-sequencing checks, record `GM_info.scriptHandler`, `GM_info.downloadMode`, browser/version, and the relevant Browser API setting. In Violentmonkey, `downloadMode: "native"` means the manual Continue path is expected; Firefox uses the manual fallback regardless of that setting. The candidate writes the same values and a machine-readable fallback reason to the console.

## Provenance rules

Classify every result:

- **Automated:** run by a test command.
- **Manual verification reported:** performed by a person and reported with environment details.
- **Not run:** no claim is made.

A mocked pass must not be described as native browser certification.

## Fixtures and privacy

- Use synthetic conversations.
- Never commit real prompts, answers, share keys, cookies, tokens, or private URLs.
- Keep fixtures minimal and deterministic.
- Ask Brave bot-checks automated submissions, so tests plant state rather than create live conversations.
