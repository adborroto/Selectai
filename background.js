importScripts('utils/api.js', 'utils/storage.js');

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.type === 'AI_REQUEST') {
    handleAIRequest(message).then(sendResponse).catch((err) => {
      sendResponse({ success: false, error: err.message });
    });
    return true;
  }

  if (message.type === 'GET_ACTIONS') {
    getActions().then((actions) => sendResponse({ success: true, actions })).catch((err) => {
      sendResponse({ success: false, error: err.message });
    });
    return true;
  }

  if (message.type === 'GET_SETTINGS') {
    getSettings().then((settings) => sendResponse({ success: true, settings })).catch((err) => {
      sendResponse({ success: false, error: err.message });
    });
    return true;
  }
});

async function handleAIRequest({ systemPrompt, userText, history = [] }) {
  const settings = await getSettings();
  const { provider, apiKey, geminiModel } = settings;
  const result = await callAI({ provider, apiKey, model: geminiModel, systemPrompt, userText, history });
  return { success: true, result };
}

// ── Context Menus ─────────────────────────────────────────────────────────────
// Registered on every SW startup (not just onInstalled) because the SW can be
// killed and restarted, which would drop any runtime-created state.

async function registerContextMenus() {
  const actions = await getActions();

  // Remove all existing menus first to avoid duplicates on SW restart
  await new Promise((resolve) => chrome.contextMenus.removeAll(resolve));

  // ── Selection context menu (right-click on selected text) ──
  if (actions.length > 0) {
    chrome.contextMenus.create({
      id: 'selectai-root',
      title: 'SelectAI',
      contexts: ['selection'],
    });

    for (const action of actions) {
      chrome.contextMenus.create({
        id: `selectai-action-${action.id}`,
        parentId: 'selectai-root',
        title: `${action.icon || '✦'} ${action.name}`,
        contexts: ['selection'],
      });
    }
  }

  // ── Extension icon right-click → Settings ──
  chrome.contextMenus.create({
    id: 'open-settings',
    title: 'Settings',
    contexts: ['action'],
  });
}

chrome.runtime.onInstalled.addListener(registerContextMenus);
registerContextMenus();

// Rebuild context menus whenever settings are saved
chrome.storage.onChanged.addListener((changes, area) => {
  if (area === 'local' && changes.settings) registerContextMenus();
});

chrome.contextMenus.onClicked.addListener(async (info, tab) => {
  if (info.menuItemId === 'open-settings') {
    chrome.tabs.create({ url: chrome.runtime.getURL('settings/settings.html') });
    return;
  }

  if (String(info.menuItemId).startsWith('selectai-action-')) {
    const actionId = info.menuItemId.replace('selectai-action-', '');
    const actions = await getActions();
    const action = actions.find((a) => a.id === actionId);
    if (!action || !tab?.id) return;

    const selectedText = info.selectionText;
    const systemPrompt = action.systemPrompt.replace('{{text}}', selectedText);

    // Run the AI call and send result back to the content script to display
    try {
      const settings = await getSettings();
      const result = await callAI({
        provider: settings.provider,
        apiKey: settings.apiKey,
        model: settings.geminiModel,
        systemPrompt,
        userText: selectedText,
      });
      chrome.tabs.sendMessage(tab.id, {
        type: 'LUMEN_CONTEXT_RESULT',
        action,
        result,
      });
    } catch (err) {
      chrome.tabs.sendMessage(tab.id, {
        type: 'LUMEN_CONTEXT_RESULT',
        action,
        error: err.message,
      });
    }
  }
});
