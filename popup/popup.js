// Injected into the active tab — must be self-contained (no content script scope access).
function getSelectionFromPage() {
  const standard = window.getSelection()?.toString().trim();
  if (standard) return standard;

  // Clipboard intercept — use window level so it runs before GDocs handlers
  let captured = '';
  const handler = (e) => { captured = e.clipboardData?.getData('text/plain') || ''; e.preventDefault(); };
  window.addEventListener('copy', handler, { capture: true, once: true });
  document.execCommand('copy');
  window.removeEventListener('copy', handler, true);
  return captured.trim() || null;
}

// ── Assets ────────────────────────────────────────────────────────────────────
const ICON_URL = chrome.runtime.getURL('icons/icon48.png');

const ICON_BACK = `<svg viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg">
  <path d="M10 3L5 8L10 13" stroke="currentColor" stroke-width="2"
    stroke-linecap="round" stroke-linejoin="round"/>
</svg>`;

const ICON_SETTINGS = `<svg viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg">
  <circle cx="8" cy="8" r="2.2" stroke="currentColor" stroke-width="1.5"/>
  <path d="M8 1.5V3M8 13V14.5M14.5 8H13M3 8H1.5M12.4 3.6L11.4 4.6M4.6 11.4L3.6 12.4M12.4 12.4L11.4 11.4M4.6 4.6L3.6 3.6"
    stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>
</svg>`;

const root = document.getElementById('root');

function header(previewText) {
  const preview = previewText
    ? `<span class="selectai-preview">${esc(previewText.slice(0, 26))}${previewText.length > 26 ? '…' : ''}</span>`
    : '';
  return `
    <div class="selectai-header">
      <img class="selectai-logo" src="${ICON_URL}" alt="SelectAI" />
      <span class="selectai-brand">SelectAI</span>
      ${preview}
    </div>
  `;
}

// ── Boot ──────────────────────────────────────────────────────────────────────
let selectedText = '';

(async () => {
  root.innerHTML = `<div class="state-row"><div class="spinner"></div>Loading…</div>`;

  try {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    if (tab?.id) {
      const [{ result }] = await chrome.scripting.executeScript({
        target: { tabId: tab.id },
        func: getSelectionFromPage,
      });
      selectedText = result || '';
    }
  } catch (_) {}

  if (!selectedText) {
    showEmpty();
    return;
  }

  const response = await new Promise((resolve) =>
    chrome.runtime.sendMessage({ type: 'GET_ACTIONS' }, resolve)
  );

  if (!response?.success || !response.actions?.length) {
    root.innerHTML = `
      ${header('')}
      <div class="error-row">No actions configured. <a id="go-settings" style="color:#5b50e8;cursor:pointer;text-decoration:underline">Open settings →</a></div>
    `;
    document.getElementById('go-settings')?.addEventListener('click', openSettings);
    return;
  }

  renderActionList(response.actions);
})();

// ── Views ─────────────────────────────────────────────────────────────────────
function showEmpty() {
  root.innerHTML = `
    ${header('')}
    <div class="empty-state">
      <strong>No text selected</strong>
      Select text on the page, then click the SelectAI icon.
    </div>
    <div class="footer">
      <div class="settings-link" id="footer-settings">${ICON_SETTINGS}<span>Settings</span></div>
    </div>
  `;
  document.getElementById('footer-settings')?.addEventListener('click', openSettings);
}

function renderActionList(actions) {
  const list = document.createElement('div');
  list.className = 'action-list';

  for (const action of actions) {
    const item = document.createElement('div');
    item.className = 'action-item';
    item.innerHTML = `
      <span class="action-icon">${action.icon || '✦'}</span>
      <span class="action-label">${esc(action.name)}</span>
    `;
    item.addEventListener('click', () => runAction(action));
    list.appendChild(item);
  }

  const footer = document.createElement('div');
  footer.className = 'footer';
  footer.innerHTML = `<div class="settings-link" id="settings-link">${ICON_SETTINGS}<span>Settings</span></div>`;
  footer.querySelector('#settings-link').addEventListener('click', openSettings);

  root.innerHTML = header(selectedText);
  root.appendChild(list);
  root.appendChild(footer);
}

// ── Run Action ─────────────────────────────────────────────────────────────────
function runAction(action) {
  root.innerHTML = `
    ${header(selectedText)}
    <div class="state-row"><div class="spinner"></div>${esc(action.name)}…</div>
  `;

  const systemPrompt = action.systemPrompt.replace('{{text}}', selectedText);

  chrome.runtime.sendMessage(
    { type: 'AI_REQUEST', systemPrompt, userText: selectedText },
    (response) => {
      if (chrome.runtime.lastError || !response?.success) {
        const msg = response?.error || 'Something went wrong.';
        root.innerHTML = `
          <div class="result-panel">
            <div class="result-header">
              <div class="result-back" id="back">${ICON_BACK}</div>
              <div class="result-title">${esc(action.name)}</div>
            </div>
            <div class="error-row">${esc(msg)}</div>
          </div>
        `;
        document.getElementById('back').addEventListener('click', () => location.reload());
        return;
      }
      showResult(action, response.result);
    }
  );
}

function showResult(action, resultText) {
  root.innerHTML = `
    <div class="result-panel">
      <div class="result-header">
        <div class="result-back" id="back">${ICON_BACK}</div>
        <div class="result-title">${esc(action.name)}</div>
      </div>
      <div class="result-text">${esc(resultText)}</div>
      <div class="result-actions">
        <button class="btn" id="copy-btn">Copy</button>
        <button class="btn btn-primary" id="apply-btn">Apply</button>
      </div>
    </div>
  `;

  document.getElementById('back').addEventListener('click', () => location.reload());

  document.getElementById('copy-btn').addEventListener('click', () => {
    navigator.clipboard.writeText(resultText).then(() => {
      const btn = document.getElementById('copy-btn');
      if (btn) { btn.textContent = 'Copied!'; setTimeout(() => { if (btn) btn.textContent = 'Copy'; }, 1500); }
    });
  });

  document.getElementById('apply-btn').addEventListener('click', async () => {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    if (tab?.id) {
      await chrome.scripting.executeScript({
        target: { tabId: tab.id },
        func: (text) => {
          const active = document.activeElement;
          if (active && (active.tagName === 'INPUT' || active.tagName === 'TEXTAREA' || active.isContentEditable)) {
            document.execCommand('insertText', false, text);
          } else {
            const sel = window.getSelection();
            if (sel?.rangeCount > 0) {
              const range = sel.getRangeAt(0);
              range.deleteContents();
              range.insertNode(document.createTextNode(text));
              sel.removeAllRanges();
            }
          }
        },
        args: [resultText],
      });
    }
    window.close();
  });
}

// ── Helpers ───────────────────────────────────────────────────────────────────
function openSettings() {
  chrome.runtime.openOptionsPage();
  window.close();
}

function esc(str) {
  return String(str)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;')
    .replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}
