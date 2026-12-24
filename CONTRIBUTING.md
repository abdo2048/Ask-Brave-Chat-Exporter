# Contributing

## Workflow

1. Read `AGENTS.md` and the relevant documents it links.
2. Create a focused branch.
3. Reproduce the issue or define the expected behavior.
4. Make the smallest safe change.
5. Add or update regression coverage.
6. Run `npm test` and `npm run check`.
7. Update `CHANGELOG.md`, `docs/STATE.md`, and design/compatibility documentation when affected.
8. Open a pull request with verification results and remaining limitations.

## Pull request checklist

- [ ] The change is focused and does not include an unrelated redesign.
- [ ] Existing defaults and preferences are preserved unless intentionally changed.
- [ ] Cited-only Sources behavior is preserved.
- [ ] No private conversation data or credentials are included.
- [ ] Tests cover the changed behavior.
- [ ] Automated and manual results are distinguished.
- [ ] Documentation is updated.
- [ ] The release artifact is unchanged unless the PR is intentionally preparing a release.

## Reporting bugs

Include:

- Userscript version.
- Browser and version.
- Userscript manager and version.
- Standard Brave Search or Safe Search.
- Steps to reproduce.
- Expected and actual behavior.
- Whether the issue occurs with sequential downloads enabled or disabled.
- Relevant console output with private data redacted.

Do not post prompts, answers, cookies, tokens, share keys, headers, or private conversation URLs.
