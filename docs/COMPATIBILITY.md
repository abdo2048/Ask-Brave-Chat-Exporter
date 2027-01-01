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

## Page-realm bridge in merged v1.5.13

The 1.5.13 integration candidate uses two manager-specific metadata directives:

- `@sandbox JavaScript` asks Tampermonkey to provide `unsafeWindow` access. On Firefox this can use Tampermonkey's special userscript world, where page callbacks must be exported with Firefox's `exportFunction`; Tampermonkey documents raw page-context fallback on other browsers.
- `@inject-into page` asks Violentmonkey to run in the page context. Violentmonkey has supported this directive since 2.10. The code uses direct callbacks only when it detects that it already shares the page realm; otherwise it requires `exportFunction`.

These metadata paths are documented manager capabilities, not proof that every installed configuration works. The integrated capture bridge has been manually tested in Firefox 150.0.3 with Tampermonkey 5.5.1. The download-sequencing observations below are separate and do not certify the capture bridge on those same combinations. If a manager cannot inject into the page and does not provide Firefox's `exportFunction`, passive API capture cannot be assumed to work.

References:

- https://www.tampermonkey.net/documentation.php?ext=hinc&q=sandbox
- https://violentmonkey.github.io/api/metadata-block/

## Merged v1.5.13 candidate: reported manual evidence

Automatic sequencing is available only when the manager/browser integration reports the Browser API download mode and exposes the completion semantics used by the exporter. Native mode and Violentmonkey on Firefox use the explicit manual Continue fallback.

| Browser / manager | Mode | Sequential setting | Reported result |
|---|---|---|---|
| Chrome 159.0.8154.113 / Tampermonkey 5.5.1 | Browser API | ON | Automatic sequencing; Markdown and HTML prompts appeared individually; PDF printing followed completion. Suggested PDF filename correct. |
| Chrome 159.0.8154.113 / Tampermonkey 5.5.1 | Browser API | OFF | Completion-aware companion downloads; PDF printing followed completion. Suggested PDF filename correct. |
| Chrome 159.0.8154.113 / Tampermonkey 5.5.1 | Default / Native | ON | PDF first, Markdown, explicit Continue prompt, then HTML. |
| Chrome 159.0.8154.113 / Tampermonkey 5.5.1 | Default / Native | OFF | PDF first, then Markdown and HTML through the native download flow. Suggested PDF filename correct. |
| Chrome 159.0.8154.113 / Violentmonkey 2.50.0 | Browser API | ON | Automatic sequencing reported working; capability reason `browser-api-completion-callbacks`. |
| Chrome 159.0.8154.113 / Violentmonkey 2.50.0 | Native | ON | Manual Continue fallback reported working; capability reason `browser-api-mode-not-enabled`. |
| Firefox 150.0.3 / Tampermonkey 5.5.1 | Browser API | OFF and ON | Previously reported integrated-candidate checks: HTML + PDF OFF; Markdown + HTML + PDF OFF and ON; successful print-preview close and completion callbacks. |
| Firefox 150.0.3 / Violentmonkey Beta 2.50.8 | Browser API | ON | PDF first, Markdown, Continue prompt, then HTML; expected fallback reason `violentmonkey-firefox-tab-download`. |
| Firefox 150.0.3 / Violentmonkey Beta 2.50.8 | Browser API | OFF | PDF first, then Markdown and HTML together; expected Firefox tab-download fallback. |
| Firefox 150.0.3 / Violentmonkey Beta 2.50.8 | Native | ON | PDF first, Markdown, Continue prompt, then HTML; expected Firefox tab-download fallback. |
| Firefox 150.0.3 / Violentmonkey Beta 2.50.8 | Native | OFF | PDF first, then Markdown and HTML together; expected Firefox tab-download fallback. |

Chrome + Tampermonkey diagnostics reported `browser: "Unknown"` in the tested build because the manager did not provide a usable browser name in the reported metadata. The manager, mode, support decision, and fallback reason were correct. This is a display/diagnostic limitation only and does not affect download behavior.

These results are reported manual evidence for the exact configurations above, not a claim that every release/browser/manager combination has been independently certified. Native Save As dialogs must be verified manually; the offline suite cannot certify them.

In Tampermonkey, select **Browser API** for automatic sequencing. In Violentmonkey on Chromium, enable **Settings | Backup → Use browser download API** and grant the downloads permission. The capability gate relies on the manager-reported `GM_info.downloadMode`; if it reports `native`, the manual Continue fallback is expected. Violentmonkey on Firefox uses the manual fallback even when Browser API is selected. In Tampermonkey + Chrome, add `/\\.(md|html|pdf)$/` to **Whitelisted File Extensions** when using the Browser API download mode.

A bare Tampermonkey/Chromium `not_succeeded` result is ambiguous. The implementation treats that result as non-blocking and records it in diagnostics; it does not treat it as confirmed cancellation. Detailed failures remain errors.

## Violentmonkey + Firefox limitation

Violentmonkey routes Firefox downloads through an in-tab path rather than `browser.downloads` on supported Firefox versions. Its `GM_download` completion callback follows the userscript manager's in-tab handoff rather than a browser-download completion event, so it cannot safely tell the exporter when a native Save As dialog closes. The exporter deliberately uses the manual Continue step rather than arbitrary delays; diagnostics report `violentmonkey-firefox-tab-download` even when Browser API mode is selected. This is an implementation limitation of the manager/browser integration, not a defect in the exporter's sequencing state machine.

For Chromium, use the Browser API option described above. The candidate logs `[ABX] Download sequencing capability` with the detected manager, browser, mode, and fallback reason whenever the sequential setting or PDF co-export ordering makes the capability relevant.

References:

- https://github.com/violentmonkey/violentmonkey/blob/v2.50.7/src/background/utils/requests.js
- https://github.com/violentmonkey/violentmonkey/blob/v2.50.7/src/injected/content/requests.js
- https://github.com/violentmonkey/violentmonkey/issues/2624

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
