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

These metadata paths are documented manager capabilities, not proof that every installed configuration works. The integrated candidate has been manually tested in Firefox 150.0.3 with Tampermonkey 5.5.1. Tampermonkey + Chrome and Violentmonkey + Chrome/Firefox remain unverified for this exact integration build. If a manager cannot inject into the page and does not provide Firefox's `exportFunction`, passive API capture cannot be assumed to work.

References:

- https://www.tampermonkey.net/documentation.php?ext=hinc&q=sandbox
- https://violentmonkey.github.io/api/metadata-block/

## Automatic-sequencing development evidence

The opt-in `GM_download` implementation has been manually reported as follows:

| Manager | Browser | Result |
|---|---|---|
| Tampermonkey 5.5.1 | Chrome 159 | Automatic sequencing and cancellation work |
| Tampermonkey | Firefox 150 | Automatic sequencing and cancellation work |
| Violentmonkey 2.50.0 | Chrome 159 | Automatic sequencing and cancellation work |
| Violentmonkey 2.50.7 | Firefox 150 | Automatic sequencing unavailable; manual fallback works |

A bare Tampermonkey/Chromium `not_succeeded` result is ambiguous. The release candidate treats it as non-blocking, continues the export, and records it in diagnostics; it does not report the result as confirmed cancellation or open a popup.

These results apply to the experimental implementation and are not a claim that the current 1.5.12 release contains automatic sequencing.

## PDF co-export ordering

When PDF is selected with Markdown and/or HTML, managers with a verified Save As completion callback use `GM_download` for companion files and wait for them all to finish before invoking native printing. The optional sequential-download setting still controls how multiple companion downloads are launched: OFF starts them in parallel and waits for all callbacks; ON starts the next only after the preceding callback. A single companion download is naturally completed before printing regardless of the setting.

When a manager/browser combination cannot provide a reliable completion callback, the exporter opens the PDF print flow first and starts ordinary browser downloads after the print call returns. The sequential-download setting still controls sequencing among those non-PDF downloads; unsupported combinations retain the documented manual fallback when that option is explicitly enabled.

## Violentmonkey + Firefox limitation

Violentmonkey does not expose a reliable native Save As completion signal in Firefox. Newer source routes Firefox downloads through an in-tab anchor path even when the Browser API setting is enabled. The exporter therefore uses manual Continue rather than arbitrary delays.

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
