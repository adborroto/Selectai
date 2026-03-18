# SelectAI

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)
[![Manifest V3](https://img.shields.io/badge/Chrome-Manifest%20V3-blue?logo=googlechrome)](manifest.json)
[![GitHub release](https://img.shields.io/github/v/release/adborroto/Selectai)](https://github.com/adborroto/Selectai/releases/latest)

A Chrome extension that lets you select text on any webpage and run AI-powered actions — translate, summarize, explain, fix grammar, and more — via **Google Gemini** or **OpenAI ChatGPT**.

![SelectAI in action](images/translate.png)

## Features

- **Selection menu** — Right-click selected text → SelectAI → choose an action
- **Toolbar popup** — Paste or type text and run any action directly
- **Providers** — Google Gemini or OpenAI ChatGPT (switch anytime in settings)
- **Custom actions** — Create your own prompts; the selected text is sent as the user message
- **Iterative refinement** — Follow up with further instructions on any result
- **Works everywhere** — Standard pages, Google Docs, and clipboard-based editors

### Default actions

| Action | What it does |
|--------|-------------|
| Translate to English | Translates any language to English |
| Summarize | Concise summary of the selected text |
| Fix Grammar | Corrects grammar and spelling |
| Make Formal | Rewrites in a professional tone |
| Make Casual | Rewrites in a conversational tone |

## Install

### Option A — Download a release (easiest)

1. Go to the [Releases page](https://github.com/adborroto/Selectai/releases/latest) and download the `selectai-x.x.x.zip` asset.
2. Unzip it into a permanent folder (don't delete it — Chrome loads the extension from that folder).
3. Open Chrome → `chrome://extensions` → enable **Developer mode** (top right).
4. Click **Load unpacked** → select the unzipped folder.
5. Click the puzzle icon → SelectAI → **Options** and add your API key.

### Option B — Clone and load from source

> No build step — this is a plain Chrome extension (MV3).

1. Clone the repo:
   ```bash
   git clone https://github.com/adborroto/Selectai.git
   cd Selectai
   ```
2. Open Chrome → `chrome://extensions` → enable **Developer mode** → **Load unpacked** → select the repo folder.
3. Click the puzzle icon → SelectAI → **Options** and configure:
   - **Provider** — Gemini or ChatGPT
   - **API key** — your key for the chosen provider ([Get a Gemini key](https://aistudio.google.com/app/apikey) · [Get an OpenAI key](https://platform.openai.com/api-keys))
   - **Gemini model** — e.g. `gemini-2.5-flash` (if using Gemini)

## Usage

1. Select any text on a webpage.
2. Right-click → **SelectAI** → pick an action.
3. The result appears in a small overlay; click **Copy** to copy it.
4. Optionally refine the result with a follow-up instruction.

Alternatively, click the SelectAI icon in the toolbar to open the popup and run actions on any text you paste there.

## Settings

| Setting | Description |
|---------|-------------|
| Provider | Google Gemini or OpenAI ChatGPT |
| API key | Stored locally on your device; never sent anywhere except your chosen provider |
| Gemini model | `gemini-2.5-flash`, `gemini-2.5-flash-lite`, `gemini-2.0-flash`, etc. |
| Custom actions | Name + system prompt; selected text is sent as the user message |
| Cursor style | Bubble indicator or wide-cursor mode when text is selected |

## Privacy

- **Your API key is stored only on your device** (`chrome.storage.local`) and is never transmitted to anyone except the AI provider you chose.
- **Your selected text is sent only to your chosen provider** (Google or OpenAI) when you trigger an action — never anywhere else.
- No analytics, telemetry, or tracking of any kind.

## Project structure

```
manifest.json          # Extension manifest (MV3)
background.js          # Service worker: API calls, context menus
popup/                 # Toolbar popup
settings/              # Options page (API key, provider, actions)
content/               # Injected scripts and styles
  content.js           # UI overlay and messaging
  selection/           # Selection detection strategies
    detector.js        # Strategy registry
    standard.js        # window.getSelection()
    google-docs.js     # Google Docs-specific
    clipboard.js       # Clipboard fallback
utils/
  api.js               # Gemini & OpenAI API calls
  storage.js           # Settings schema and defaults
icons/                 # 16 / 48 / 128 px
```

## Contributing

Contributions are welcome! Please read [CONTRIBUTING.md](CONTRIBUTING.md) before opening a PR.

For bugs or feature requests, use the [issue templates](.github/ISSUE_TEMPLATE/).

## Security

API keys are handled entirely on the client — see the full [security policy](SECURITY.md).

To report a vulnerability privately, use [GitHub Security Advisories](../../security/advisories/new).

## License

[MIT](LICENSE)
