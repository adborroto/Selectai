# Contributing to SelectAI

Thanks for your interest in contributing! This is a zero-build Chrome extension (plain JS, no bundler), so the setup is minimal.

## Getting started

1. Fork and clone the repo:
   ```bash
   git clone https://github.com/<your-username>/selection.git
   cd selection
   ```

2. Load the extension in Chrome:
   - Go to `chrome://extensions`
   - Enable **Developer mode** (top right)
   - Click **Load unpacked** and select the repo folder

3. After editing any file, go to `chrome://extensions` and click the reload icon on the SelectAI card (or press `Ctrl+R` / `Cmd+R` on that page).

## Project structure

```
manifest.json          # MV3 extension manifest
background.js          # Service worker — API calls, context menu setup
popup/                 # Toolbar popup (popup.html / popup.js / popup.css)
settings/              # Options page (API key, provider, custom actions)
content/
  content.js           # Injected UI — result bubble, event handling
  content.css
  selection/
    detector.js        # Selection strategy registry
    standard.js        # window.getSelection() strategy
    google-docs.js     # Google Docs-specific strategy
    clipboard.js       # Clipboard fallback strategy
utils/
  api.js               # Gemini & OpenAI API calls
  storage.js           # Settings schema, defaults, helpers
icons/                 # 16 / 48 / 128 px PNGs
```

## How to contribute

- **Bug fixes** — open an issue first if the bug isn't obvious, so we can align on the fix.
- **New features** — open a feature request issue before writing code; large changes benefit from upfront discussion.
- **New AI provider** — add a strategy in `utils/api.js` and the corresponding UI in `settings/`.
- **New selection strategy** — add a file under `content/selection/` and register it in `detector.js`.

## Pull request checklist

- [ ] Changes are scoped and do not mix unrelated concerns
- [ ] No API keys, tokens, or secrets are introduced
- [ ] The extension loads without errors in Chrome (check DevTools console)
- [ ] New settings include sensible defaults in `utils/storage.js`
- [ ] PR description explains *why* the change is needed, not just what it does

## Code style

- Plain ES2020+, no build step, no npm
- Prefer `const`/`let` over `var`
- Use `chrome.storage.local` for any persistent state — never `localStorage`
- Keep content scripts lean; heavy logic belongs in `background.js` or `utils/`

## Releasing a new version

Releases are created automatically by a GitHub Action when a version tag is pushed. The action zips the extension files, validates that the tag matches `manifest.json`, and attaches the zip to a GitHub Release.

Steps for maintainers:

1. Bump the `version` field in `manifest.json` (e.g. `1.0.0` → `1.1.0`).
2. Commit and push:
   ```bash
   git add manifest.json
   git commit -m "chore: bump version to 1.1.0"
   git push
   ```
3. Tag and push the tag:
   ```bash
   git tag v1.1.0
   git push origin v1.1.0
   ```

The action will run, validate the version, build the zip, and publish the release. Pre-release versions (tags containing a `-`, e.g. `v1.1.0-beta.1`) are automatically marked as pre-releases on GitHub.

## Reporting bugs

Use the [Bug Report](.github/ISSUE_TEMPLATE/bug_report.md) issue template. Include:
- Chrome version and OS
- Steps to reproduce
- Expected vs actual behavior
- Any console errors from the extension's service worker or content script
