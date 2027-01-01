# Release Process

## Principle

Publishing is manual and owner-controlled. Automation verifies integrity; it does not grant permission to publish.

## Before a release

1. Confirm the current version in `Ask-Brave-Chat-Exporter.js`, `CHANGELOG.md`, and `docs/STATE.md`.
2. Run `npm test` and `npm run check`.
3. Run relevant browser and manual tests, including Violentmonkey Chromium with Browser API on/off and Violentmonkey Firefox's intentional manual fallback.
4. Review the diff for debug code, private data, and unintended design changes.
5. Record automated and manual verification separately.
6. Preserve the previous release artifact.

## GitHub artifact

The root file is the stable update target:

```text
Ask-Brave-Chat-Exporter.js
```

Do not move or rename it without planning update consequences.

Record its SHA-256 in `docs/STATE.md`.

## GreasyFork variant

GreasyFork uses a platform-specific metadata header:

- GreasyFork-hosted Marked: `https://update.greasyfork.org/scripts/506699/marked.js`
- `@license CC0-1.0`
- No source-level GitHub update/download URLs are required; GreasyFork manages update metadata.

The runtime body after the metadata block must be byte-identical to the GitHub artifact.

## Dependency policy

- GitHub uses `marked@15.0.12` from jsDelivr.
- GreasyFork uses its hosted Marked script because external dependency forms used by GitHub are not accepted there.
- Both currently resolve to Marked 15.0.12.
- The 1.5.13 candidate adds `GM_download`, `GM_info`, and `unsafeWindow`; both publication variants must declare the same runtime grants.
- The integration candidate uses `@sandbox JavaScript` for Tampermonkey's Firefox page bridge and `@inject-into page` for Violentmonkey page-world injection. These manager-specific metadata directives must be preserved in both variants where supported.
- Do not replace one platform's dependency form with the other's.

## Release checklist

- [ ] Version bumped.
- [ ] Changelog updated.
- [ ] State document updated.
- [ ] Syntax and offline tests pass.
- [ ] Relevant browser/manual tests recorded, including required Browser API settings and fallback modes.
- [ ] Root script hash recorded.
- [ ] GitHub/GreasyFork body parity verified.
- [ ] No private data or secrets included.
- [ ] Previous release preserved.
- [ ] Owner approval obtained before publication.
