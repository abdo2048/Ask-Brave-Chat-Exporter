# Compatibility

## Userscript managers

| Manager | Status |
|---|---|
| Tampermonkey | Intended target |
| Violentmonkey | Intended target |
| Greasemonkey | Not supported |

Exact browser/manager/version combinations are not all independently certified.

## Current release

Version 1.5.12 uses `@grant none` and native browser downloads. Sequential mode uses the explicit **Continue to next file** gate.

## 1.5.13 release candidate

The candidate adds `@grant GM_download` and `@grant GM_info`. Automatic sequencing is opt-in and default off. Native downloads remain the default path when the option is disabled.

## Page-realm bridge integration candidate

The 1.5.13 integration candidate uses two manager-specific metadata directives:

- `@sandbox JavaScript` asks Tampermonkey to provide `unsafeWindow` access. On Firefox this can use Tampermonkey's special userscript world, where page callbacks must be exported with Firefox's `exportFunction`; Tampermonkey documents raw page-context fallback on other browsers.
- `@inject-into page` asks Violentmonkey to run in the page context. Violentmonkey has supported this directive since 2.10. The code uses direct callbacks only when it detects that it already shares the page realm; otherwise it requires `exportFunction`.

These metadata paths are documented manager capabilities, not proof that every installed configuration works. The integrated capture bridge has been manually tested in Firefox 150.0.3 with Tampermonkey 5.5.1. The download-sequencing observations below are separate and do not certify the capture bridge on those same combinations. If a manager cannot inject into the page and does not provide Firefox's `exportFunction`, passive API capture cannot be assumed to work.

References:

- https://www.tampermonkey.net/documentation.php?ext=hinc&q=sandbox
- https://violentmonkey.github.io/api/metadata-block/

## Automatic-sequencing development evidence

The table below records earlier development experiments on the listed manager versions. These observations are not fresh manual certification of the current integrated v1.5.13 candidate; its Browser API capability gate is covered by automated tests but still requires confirmation in each installed manager with its current settings.

## Integrated v1.5.13 candidate: reported manual evidence

| Browser / manager | Feature exercised | Reported result | Scope |
|---|---|---|---|
| Firefox 150.0.3 / Tampermonkey 5.5.1 | HTML + PDF, Markdown + HTML + PDF, Sequential OFF and ON, print-preview close | Passed | Integrated candidate; this is one verified configuration |
| Chrome / Tampermonkey | PDF suggested filename and restoration of Brave tab title after the filename fix | Reported working | Focused PDF-path check; versions/logs not supplied |
| Google Chrome / Violentmonkey | Sequential downloads with option ON | Automatic sequencing reported working | Console confirmed `downloadMode: "browser"`, `supported: true`, and `browser-api-completion-callbacks`; exact versions not supplied |
| Google Chrome / Violentmonkey | Sequential ON with **Use browser download API disabled** | Manual Continue fallback worked | Reported manual test; exact versions not supplied |
| Firefox / Violentmonkey | Sequential downloads with option ON | Manual Continue fallback | Expected limitation of Violentmonkey's current Firefox tab-download path; automatic Save As closure is not exposed |

The opt-in `GM_download` implementation has been manually reported as follows:

| Manager | Browser | Required mode | Reported download result |
|---|---|---|---|
| Tampermonkey 5.5.1 | Chrome 159 | Browser API | Automatic sequencing and cancellation work |
| Tampermonkey | Firefox 150 | Browser API | Automatic sequencing and cancellation work |
| Violentmonkey 2.50.0 | Chromium 159 | Browser API enabled + downloads permission | Automatic sequencing and cancellation work |
| Violentmonkey 2.50.7 | Firefox 150 | Any mode | Automatic sequencing unavailable; manual fallback works |

Violentmonkey on Chromium requires the explicit **Settings | Backup → Use browser download API** option and the downloads permission. In Violentmonkey 2.50.7, `GM_info.downloadMode` reports `native` or `browser`; only `browser` selects the automatic path. The option is off by default and is located at **Settings | Backup → Use browser download API**. If the manager reports `native`, the manual Continue step is expected. A separate Google Chrome + Violentmonkey test with this option disabled and Sequential ON confirmed that the manual fallback works; exact versions were not supplied. Violentmonkey on Firefox uses a tab-based download path, so the manual step remains intentional even when Browser API is selected.

A bare Tampermonkey/Chromium `not_succeeded` result is ambiguous. The release candidate treats it as non-blocking, continues the export, and records it in diagnostics; it does not report the result as confirmed cancellation or open a separate confirmation popup.

These observations apply to the experimental download implementation and are not a claim that the current 1.5.12 release contains automatic sequencing.

## PDF co-export ordering

When PDF is selected with Markdown and/or HTML, managers with a verified Save As completion callback use `GM_download` for companion files and wait for them all to finish before invoking native printing. The optional sequential-download setting still controls how multiple companion downloads are launched: OFF starts them in parallel and waits for all callbacks; ON starts the next only after the preceding callback. A single companion download is naturally completed before printing regardless of the setting.

When a manager/browser combination cannot provide a reliable completion callback, the exporter opens the PDF print flow first and starts ordinary browser downloads after the print call returns. The sequential-download setting still controls sequencing among those non-PDF downloads; unsupported combinations retain the documented manual fallback when that option is explicitly enabled.

## Violentmonkey + Firefox limitation

Violentmonkey routes Firefox downloads through an in-tab path rather than `browser.downloads` on supported Firefox versions. Its `GM_download` completion callback follows the userscript manager's in-tab handoff rather than a browser-download completion event, so it cannot safely tell the exporter when a native Save As dialog closes. The exporter deliberately uses the manual Continue step rather than arbitrary delays. This is an implementation limitation of the manager/browser integration, not a defect in the exporter's sequencing state machine.

For Chromium, use the Browser API option described above. The candidate logs `[ABX] Download sequencing capability` with the detected manager, browser, mode, and fallback reason whenever the sequential setting or PDF co-export ordering makes the capability relevant.

References:

- https://github.com/violentmonkey/violentmonkey/blob/v2.50.7/src/background/utils/requests.js
- https://github.com/violentmonkey/violentmonkey/blob/v2.50.7/src/injected/content/requests.js
- https://github.com/violentmonkey/violentmonkey/issues/2624

## Publication variants

| Variant | Marked source | Update metadata |
|---|---|---|
| GitHub | jsDelivr `marked@15.0.12` | Explicit `@updateURL` and `@downloadURL` |
| GreasyFork | GreasyFork-hosted script 506699 | Platform-managed |

Both currently use Marked 15.0.12. Runtime bodies must remain identical.
