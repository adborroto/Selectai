# SelectAI

Chrome extension: select text on any webpage and run AI-powered actions (translate, summarize, explain, etc.) via **Google Gemini** or **OpenAI ChatGPT**.

## Features

- **Selection menu** — Right-click selected text → **SelectAI** → choose an action
- **Providers** — Google Gemini or OpenAI ChatGPT (configurable in settings)
- **Custom actions** — Add your own prompts; each action sends the selected text to the AI with a system prompt
- **Works everywhere** — Standard pages, Google Docs, and clipboard support

## Install

1. Clone the repo:
   ```bash
   git clone https://github.com/adborroto/Selectai.git
   cd Selectai
   ```
2. Open Chrome → `chrome://extensions` → enable **Developer mode** → **Load unpacked** → select the `Selectai` folder.
3. Open the extension options (click the puzzle icon → SelectAI → Options) and set:
   - **Provider** (Gemini or ChatGPT)
   - **API key** for the chosen provider
   - **Gemini model** (if using Gemini)

## Usage

1. Select text on any page.
2. Right-click → **SelectAI** → pick an action (e.g. Translate, Summarize, Explain).
3. Result appears in a small popup; you can copy it.

## Settings

- **Provider** — Google Gemini or OpenAI ChatGPT
- **API key** — Stored locally; never sent except to the chosen provider
- **Gemini model** — e.g. `gemini-2.5-flash`, `gemini-2.5-flash-lite`
- **Custom actions** — Name + system prompt; the selected text is sent as the user message

## Project structure

```
├── manifest.json          # Extension manifest (MV3)
├── background.js          # Service worker: API calls, context menus
├── popup/                 # Toolbar popup
├── settings/              # Options page (API key, provider, actions)
├── content/               # Injected scripts (selection, UI)
│   ├── selection/         # Selection handling (standard, Google Docs, clipboard)
│   └── content.js         # UI and messaging
├── utils/                 # api.js, storage.js
└── icons/                 # 16, 48, 128
```

## License

MIT
