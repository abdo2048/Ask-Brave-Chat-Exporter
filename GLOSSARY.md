# Glossary

| Term | Meaning |
|---|---|
| **Ask Brave** | Brave's AI answer product at `search.brave.com/ask`. |
| **conversation** | One chat thread, commonly identified by a `conversation` URL parameter. |
| **turn** | One question and answer within a conversation. |
| **TAP** | Brave's internal Ask pipeline name visible in `/api/tap/v1/` paths. |
| **stream** | NDJSON response carrying answer events. |
| **state** | Replayable conversation data returned by Brave. |
| **NDJSON** | Newline-delimited JSON; split on `\n`, not `\n\n`. |
| **`text_delta`** | Stream event containing answer text. |
| **`inline_entity`** | Named inline item that must be associated with answer text. |
| **citation** | A formal source attached to an answer event. |
| **Sources** | Cited URLs included only after an unambiguous visible-answer match. |
| **shopping result** | Passively captured Brave product data, separate from formal Sources. |
| **`__ABX`** | Short name for `window.__braveExporterData`, the captured-state store. |
| **visible answer** | The answer currently shown by Brave and selected for export. |
| **Auto / API only / Clipboard only** | Supported capture modes. |
| **slug** | Unique anchor ID derived from heading text. |
| **type token** | Shared `--text-scale-*` CSS custom property. |
| **Reading** | PDF profile that preserves reader surfaces, cited Sources, and shopping. |
| **Print-friendly** | PDF profile optimized for paper, with Sources and shopping hidden. |
| **sequential downloads** | Opt-in behavior that starts selected file downloads in order. |
| **manual fallback** | Explicit Continue step used when automatic dialog sequencing is unsupported. |
| **planted conversation** | Synthetic DOM and captured state used by tests instead of a live conversation. |
