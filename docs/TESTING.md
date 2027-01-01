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

## Manual verification

**Manual verification reported for the merged v1.5.13 candidate (2027-01-01):**

### Chrome + Tampermonkey

Chrome 159.0.8154.113 with Tampermonkey 5.5.1. The Tampermonkey Browser API setting was tested both enabled and at its Default/Native value; `/\.(md|html|pdf)$/` was added to Whitelisted File Extensions.

| Download mode | Sequential | Observed result |
|---|---:|---|
| Browser API | ON | Supported capability. Markdown and HTML Save As prompts appeared individually; the PDF print dialog appeared after the companion downloads completed. The suggested PDF filename was correct. |
| Browser API | OFF | Supported capability. The companion downloads completed before the PDF print dialog; prompts did not overlap, and the suggested PDF filename was correct. |
| Default / Native | ON | Unsupported automatic completion, as expected. PDF appeared first, then Markdown, then the explicit Continue to next file prompt, then HTML. |
| Default / Native | OFF | Unsupported automatic completion, as expected. PDF appeared first, followed by Markdown and HTML in the browser's native download flow. The suggested PDF filename was correct. |

The Chrome + Tampermonkey diagnostics reported `browser: "Unknown"` even though the browser/version were known from the test environment. The mode, manager, supported flag, and reason were correct. This is a diagnostic-label limitation only; it did not affect path selection or sequencing.

### Chrome + Violentmonkey

Chrome 159.0.8154.113 with Violentmonkey 2.50.0. The earlier manual checks reported automatic sequencing when the Browser API option was enabled and the manual Continue fallback when it was disabled, with Sequential ON. The reported capability reason was `browser-api-completion-callbacks` in Browser API mode and `browser-api-mode-not-enabled` in Native mode. The exact versions are now recorded from the follow-up environment report.

### Firefox + Tampermonkey

Firefox 150.0.3 with Tampermonkey 5.5.1. Previously reported integrated-candidate checks covered HTML + PDF with Sequential OFF, Markdown + HTML + PDF with Sequential OFF and ON, automatic preview closure after successful printing, and `GM_download` completion callbacks.

### Firefox + Violentmonkey

Firefox 150.0.3 with Violentmonkey Beta 2.50.8. All four combinations were exercised:

| Browser API | Sequential | Observed result |
|---|---:|---|
| Enabled | ON | PDF appeared first, then Markdown, then the Continue prompt, then HTML. Capability correctly remained unsupported because of the Firefox tab-download path. |
| Enabled | OFF | PDF appeared first, then Markdown and HTML appeared together. |
| Disabled / Native | ON | PDF appeared first, then Markdown, then the Continue prompt, then HTML. |
| Disabled / Native | OFF | PDF appeared first, then Markdown and HTML appeared together. |

The corresponding diagnostics used `violentmonkey-firefox-tab-download` in both Browser API and Native modes. This is the expected fallback, not a failure.

These are reported manual observations of the listed installed configurations. They do not claim certification of every browser/manager version, mobile behavior, or every native Save As cancellation path.

### Automated versus manual evidence

The offline Node tests use synthetic state. They cover the capability matrix, fallback wiring, PDF co-export ordering, parallel-versus-sequential companion behavior, and print-preview lifecycle, but do not prove native Save As dialogs or installed-manager behavior. Post-merge CI run #75 completed both `npm test` and `npm run check` successfully.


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
