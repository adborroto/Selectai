# Security Policy

## Supported Versions

| Version | Supported |
| ------- | --------- |
| 1.x     | Yes       |

## How API Keys Are Handled

SelectAI never collects, transmits, or stores your API keys on any server.

- Keys are entered locally in the extension's Options page
- Keys are stored exclusively in `chrome.storage.local` on your own device
- Keys are only sent directly to the provider you selected (Google or OpenAI) when you trigger an action
- No analytics, telemetry, or third-party services receive your keys or your selected text

## Reporting a Vulnerability

If you discover a security vulnerability, please **do not** open a public issue.

Instead, report it privately by opening a [GitHub Security Advisory](../../security/advisories/new) or by emailing the maintainer directly (see the GitHub profile).

Please include:

- A description of the vulnerability and its potential impact
- Steps to reproduce or a proof-of-concept
- Any suggested mitigations if you have them

You can expect an acknowledgement within 48 hours and a resolution or status update within 7 days.

## Scope

In scope:
- Extension source code in this repository
- Secrets/credential leakage
- XSS or script injection via the extension's UI
- Permission abuse

Out of scope:
- Vulnerabilities in Google Gemini or OpenAI APIs themselves
- Attacks requiring physical access to the user's machine
