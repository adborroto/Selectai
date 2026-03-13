const DEFAULT_ACTIONS = [
  {
    id: "translate",
    name: "Translate to English",
    icon: "🌐",
    mode: "write",
    systemPrompt:
      "Translate the following text to English. Return only the translation as plain text, no markdown or formatting.",
    enabled: true,
    builtIn: true,
  },
  {
    id: "summarize",
    name: "Summarize",
    icon: "📝",
    mode: "read",
    systemPrompt:
      "Summarize the following text concisely in 2-3 sentences. Output plain text only, no markdown or formatting.",
    enabled: true,
    builtIn: true,
  },
  {
    id: "fix_grammar",
    name: "Fix Grammar",
    icon: "🎓",
    mode: "write",
    systemPrompt:
      "Fix grammar and spelling in the following text. Return only the corrected text as plain text, no markdown or formatting.",
    enabled: true,
    builtIn: true,
  },
  {
    id: "make_formal",
    name: "Make Formal",
    icon: "👔",
    mode: "write",
    systemPrompt:
      "Rewrite the following text in a formal, professional tone. Return only the rewritten text as plain text, no options, explanations, markdown, or formatting.",
    enabled: true,
    builtIn: true,
  },
  {
    id: "make_casual",
    name: "Make Casual",
    icon: "😊",
    mode: "write",
    systemPrompt:
      "Rewrite the following text in a casual, friendly tone. Return only the rewritten text as plain text, no options, explanations, markdown, or formatting.",
    enabled: true,
    builtIn: true,
  },
];

const DEFAULT_SETTINGS = {
  provider: "gemini",
  geminiModel: "gemini-2.5-flash",
  apiKey: "",
  customActions: [],
  actionOrder: DEFAULT_ACTIONS.map((a) => a.id),
  disabledActions: [],
  selectionIndicator: "cursor", // 'bubble' | 'cursor' | 'none'
};

async function getSettings() {
  return new Promise((resolve) => {
    chrome.storage.local.get(["settings"], (result) => {
      resolve({ ...DEFAULT_SETTINGS, ...(result.settings || {}) });
    });
  });
}

async function saveSettings(settings) {
  return new Promise((resolve) => {
    chrome.storage.local.set({ settings }, resolve);
  });
}

async function getActions() {
  const settings = await getSettings();
  const {
    customActions = [],
    actionOrder = [],
    disabledActions = [],
  } = settings;

  const allActions = [
    ...DEFAULT_ACTIONS.map((a) => ({
      ...a,
      enabled: !disabledActions.includes(a.id),
    })),
    ...customActions.map((a) => ({
      ...a,
      builtIn: false,
      enabled: !disabledActions.includes(a.id),
    })),
  ];

  // Sort by actionOrder, then append any actions not in the order list
  const ordered = [];
  const remaining = [...allActions];

  for (const id of actionOrder) {
    const idx = remaining.findIndex((a) => a.id === id);
    if (idx !== -1) {
      ordered.push(remaining.splice(idx, 1)[0]);
    }
  }

  return [...ordered, ...remaining].filter((a) => a.enabled);
}
