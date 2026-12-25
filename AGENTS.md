# AGENTS.md

This repository is the source of truth for **Ask Brave Chat Exporter**, a userscript that exports Ask Brave conversations to Markdown, standalone HTML, and browser print-to-PDF.

## Start here

Read these files in order before making changes:

1. `docs/STATE.md` — current release and development status.
2. `docs/INVARIANTS.md` — behavior that must be preserved.
3. `docs/ARCHITECTURE.md` — code map and data flow.
4. `docs/DESIGN.md` — approved visual and interaction rules.
5. `docs/TESTING.md` — test commands, coverage, and limitations.
6. `docs/COMPATIBILITY.md` — supported managers, browsers, and publication variants.
7. `docs/RELEASE.md` — release integrity and GitHub/GreasyFork differences.

Use `GLOSSARY.md` for project terminology.

## Repository map

| Path | Purpose |
|---|---|
| `Ask-Brave-Chat-Exporter.js` | Canonical GitHub userscript and stable update target. |
| `README.md` | GitHub product documentation. |
| `docs/greasyfork-description.md` | GreasyFork product description source. |
| `CHANGELOG.md` | Public release history. |
| `TECHNICAL.md` | Public technical overview. |
| `docs/` | Development rules, architecture, design, testing, compatibility, and release process. |
| `tests/` | Offline and browser regression tests. |
| `tests/vendor/` | Pinned third-party assets used only by tests. |
| `tools/` | Local verification and release-integrity scripts. |
| `.github/` | Issue templates and continuous integration. |

## Working rules

- Make the smallest change that solves the problem.
- Do not bundle a redesign with a bug fix.
- Do not rewrite the exporter from scratch.
- Keep script comments focused on current behavior and intent. Exclude experimental history, prior conflicts, debugging iterations, and testing commentary.
- When code changes, update or remove affected comments in the same change. Comments are part of the product and must read as if written by one consistent maintainer.
- Preserve `@run-at document-start` and passive capture.
- Preserve cited-only Sources behavior. Do not add uncited resource modes.
- Keep shopping results separate from formal Sources.
- Do not add HTML sanitization to the exporter; the existing unsanitized-HTML warning is intentional.
- Keep one published userscript. Use branches and tags for development, not separate stable/experimental products.
- Sequential downloads remain opt-in and default off. Automatic sequencing may be used only where supported, with the manual Continue fallback elsewhere.
- Do not claim that mocked or headless tests prove native Save As, print-dialog, installed-manager, or physical Android behavior.
- Never put private conversation content, tokens, cookies, share keys, or personal data in fixtures, issues, or commits.
- Do not publish, tag, or create a release without owner approval.

## Before editing

| Area | Required reading |
|---|---|
| Capture or matching | `docs/ARCHITECTURE.md`, `docs/INVARIANTS.md` |
| Export generation | `docs/ARCHITECTURE.md`, `docs/TESTING.md` |
| UI or colors | `docs/DESIGN.md` |
| Downloads | `docs/COMPATIBILITY.md`, `docs/INVARIANTS.md` |
| Metadata or dependencies | `docs/RELEASE.md` |
| Tests | `docs/TESTING.md` |

## Verification

Run:

```bash
npm test
npm run check
```

Run relevant browser tests when changing DOM, layout, capture, or print behavior. Record results as automated, manually reported, or not run.

## Documentation style

Use impersonal, evidence-based wording:

- `Decision:` instead of “the owner decided”.
- `Automated verification:` instead of “the assistant ran”.
- `Manual verification reported:` instead of “I tested”.
- `Limitation:` instead of speculative narration.
- `Status:` for current state; `Decision record:` for rationale.

Update `docs/STATE.md`, `CHANGELOG.md`, and relevant tests when behavior changes.
