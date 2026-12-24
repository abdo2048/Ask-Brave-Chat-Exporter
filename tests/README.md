# Offline tests

The Node suite is self-contained and uses `tests/vendor/marked.min.js`.

```bash
npm test
npm run check
```

Individual tests accept the userscript path:

```bash
node tests/test_visible_answers.mjs Ask-Brave-Chat-Exporter.js
```

Browser/print tests are documented in `docs/TESTING.md` and require additional local tooling.
