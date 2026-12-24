# Security Policy

## Reporting a vulnerability

Open a private security report through GitHub's security advisory feature when available. Do not include live credentials or private conversation content in a public issue.

Reports should identify the affected version, environment, impact, and reproduction steps using synthetic or redacted data.

## Privacy model

- Ask Brave conversation data stays in the current page session.
- The exporter does not send captured content to a separate service.
- Capture is passive and observes requests the page already made.
- Clipboard access observes Brave's own clipboard writes; the script does not read the clipboard.
- Diagnostics are local and explicitly user-triggered.

## Exported HTML

Standalone exported HTML is intentionally not sanitized. Treat it as untrusted when the conversation content is untrusted. The sandboxed PDF preview CSP does not protect a separately downloaded HTML file.

## Sensitive data

Never commit or publish:

- Prompts or answers from private conversations.
- Conversation share URLs or symmetric keys.
- Cookies, tokens, authorization headers, or session data.
- `window.__braveExporterData` dumps.
- Private URLs or unredacted screenshots.

## Dependency policy

GitHub and GreasyFork use different hosted forms of Marked 15.0.12 for platform-policy reasons. Pinning a version prevents floating upgrades but does not sanitize output.
