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

## Manager setup for automatic sequencing

### Tampermonkey

1. Open the Tampermonkey dashboard.
2. Open **Settings**.
3. Set **Config mode** to **Advanced**.
4. Set **Download Mode** to **Browser API**.
5. Add `\.(md|html|pdf)$` to **Whitelisted File Extensions**.
6. Save the settings.

### Violentmonkey

1. Open the extension settings.
2. Enable **Use browser download API**.
3. Use Chrome/Chromium for automatic sequencing. Firefox retains the manual fallback.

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
