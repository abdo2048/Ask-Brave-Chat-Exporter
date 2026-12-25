# Testing

## Quick checks

Run from the repository root:

```bash
npm install
npm test
npm run check
```

`npm install` is only needed to create the local lockfile/package metadata; the current test suite has no runtime dependencies.

`npm run check` validates script syntax, release metadata, dependencies, version consistency, SHA-256, and the comment policy.

## Offline Node regressions

| Test | Coverage |
|---|---|
| `test_copy_labels.mjs` | Metadata, supported hosts, localized Copy labels, pinned Marked version |
| `test_question_text.mjs` | Raw multiline questions, UI-control removal, clone safety, matching normalization |
| `test_visible_answers.mjs` | Visible/regenerated answer selection and unambiguous Sources attachment |
| `test_shopping_diagnostics.mjs` | Passive shopping capture, signed association, rendering, diagnostics privacy |
| `test_auto_sequential.mjs` | `GM_download` capability matrix, Blob URL cleanup, cancellation, ambiguity, failures, fallback wiring |
| `test_filename_templates.mjs` | Filename variables, local date/time formatting, optional chat ID, sanitization, title truncation |
| `test_html_metadata.mjs` | Editable metadata wiring, explicit saving, PDF exclusion, URL validation, print hiding, fallback guidance |
| `test_pdf_preview_timeout.mjs` | Preview timeout lifecycle while a native print dialog is open |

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
- Violentmonkey + Chrome.
- Violentmonkey + Firefox fallback.
- Save As cancellation and continuation.
- Browser print-to-PDF.
- Mobile keyboard/viewport behavior on a physical device when relevant.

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
