// Settings page — auto-saves on every change

let currentSettings = null;
let editingActionId = null;
let _saveTimer = null;

// ── Init ──────────────────────────────────────────────────────────────────────
document.addEventListener('DOMContentLoaded', async () => {
  currentSettings = await loadSettings();
  renderPage();
  bindEvents();
});

async function loadSettings() {
  return new Promise((resolve) => {
    chrome.storage.local.get(['settings'], (result) => {
      const saved = result.settings || {};
      resolve({
        provider: saved.provider || 'gemini',
        geminiModel: saved.geminiModel || 'gemini-2.5-flash',
        apiKey: saved.apiKey || '',
        customActions: saved.customActions || [],
        actionOrder: saved.actionOrder || DEFAULT_ACTIONS.map((a) => a.id),
        disabledActions: saved.disabledActions || [],
        selectionIndicator: (() => {
          if (saved.selectionIndicator) return saved.selectionIndicator;
          if (saved.showBubbleOnSelection === false) return "none";
          return "cursor";
        })(),
      });
    });
  });
}

function renderPage() {
  document.getElementById('provider').value = currentSettings.provider;
  document.getElementById('gemini-model').value = currentSettings.geminiModel;
  document.getElementById('api-key').value = currentSettings.apiKey;
  document.getElementById('selection-indicator').value = currentSettings.selectionIndicator || "cursor";
  updateModelFieldVisibility();
  renderActionsList();
}

function updateModelFieldVisibility() {
  const isGemini = document.getElementById('provider').value === 'gemini';
  document.getElementById('gemini-model-field').style.display = isGemini ? '' : 'none';
}

// ── Persist ───────────────────────────────────────────────────────────────────
function persist() {
  chrome.storage.local.set({ settings: currentSettings }, () => {
    showSavedIndicator();
  });
}

// Debounced persist for text inputs — waits 600ms after last keystroke
function persistDebounced() {
  clearTimeout(_saveTimer);
  _saveTimer = setTimeout(persist, 600);
}

function showSavedIndicator() {
  const el = document.getElementById('saved-indicator');
  if (!el) return;
  el.classList.add('visible');
  clearTimeout(el._hideTimer);
  el._hideTimer = setTimeout(() => el.classList.remove('visible'), 2000);
}

// ── Actions List ──────────────────────────────────────────────────────────────
function getAllActionsOrdered() {
  const { customActions, actionOrder, disabledActions } = currentSettings;

  const all = [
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

  const ordered = [];
  const remaining = [...all];
  for (const id of actionOrder) {
    const idx = remaining.findIndex((a) => a.id === id);
    if (idx !== -1) ordered.push(remaining.splice(idx, 1)[0]);
  }
  return [...ordered, ...remaining];
}

function renderActionsList() {
  const container = document.getElementById('actions-list');
  const actions = getAllActionsOrdered();
  container.innerHTML = '';

  for (const action of actions) {
    const row = document.createElement('div');
    row.className = 'action-row';
    row.dataset.id = action.id;
    row.draggable = true;

    const editBtn = !action.builtIn
      ? `<button class="btn btn-sm" data-action="edit" data-id="${action.id}">Edit</button>
         <button class="btn btn-sm btn-danger" data-action="delete" data-id="${action.id}">Delete</button>`
      : '';

    row.innerHTML = `
      <span class="drag-handle" title="Drag to reorder">⠿</span>
      <span class="action-icon">${action.icon || '✦'}</span>
      <span class="action-name">${escapeHtml(action.name)}</span>
      ${action.builtIn ? '<span class="action-badge">built-in</span>' : ''}
      <div class="action-row-buttons">${editBtn}</div>
      <input type="checkbox" class="action-toggle" data-id="${action.id}" ${action.enabled ? 'checked' : ''} />
    `;

    container.appendChild(row);
  }

  bindActionRowEvents(container);
  bindDragDrop(container);
}

function bindActionRowEvents(container) {
  container.querySelectorAll('.action-toggle').forEach((toggle) => {
    toggle.addEventListener('change', (e) => {
      const id = e.target.dataset.id;
      if (e.target.checked) {
        currentSettings.disabledActions = currentSettings.disabledActions.filter((x) => x !== id);
      } else {
        if (!currentSettings.disabledActions.includes(id)) currentSettings.disabledActions.push(id);
      }
      persist();
    });
  });

  container.querySelectorAll('[data-action="edit"]').forEach((btn) => {
    btn.addEventListener('click', (e) => openEditModal(e.target.dataset.id));
  });

  container.querySelectorAll('[data-action="delete"]').forEach((btn) => {
    btn.addEventListener('click', (e) => deleteCustomAction(e.target.dataset.id));
  });
}

// ── Drag & Drop ───────────────────────────────────────────────────────────────
let dragSrcRow = null;

function bindDragDrop(container) {
  container.querySelectorAll('.action-row').forEach((row) => {
    row.addEventListener('dragstart', (e) => {
      dragSrcRow = row;
      row.classList.add('dragging');
      e.dataTransfer.effectAllowed = 'move';
    });

    row.addEventListener('dragend', () => {
      row.classList.remove('dragging');
      container.querySelectorAll('.action-row').forEach((r) => r.classList.remove('drag-over'));
    });

    row.addEventListener('dragover', (e) => {
      e.preventDefault();
      e.dataTransfer.dropEffect = 'move';
      container.querySelectorAll('.action-row').forEach((r) => r.classList.remove('drag-over'));
      if (row !== dragSrcRow) row.classList.add('drag-over');
    });

    row.addEventListener('drop', (e) => {
      e.preventDefault();
      if (dragSrcRow && dragSrcRow !== row) {
        const rows = [...container.querySelectorAll('.action-row')];
        const srcIdx = rows.indexOf(dragSrcRow);
        const destIdx = rows.indexOf(row);
        if (srcIdx < destIdx) container.insertBefore(dragSrcRow, row.nextSibling);
        else container.insertBefore(dragSrcRow, row);

        currentSettings.actionOrder = [...container.querySelectorAll('.action-row')].map(
          (r) => r.dataset.id
        );
        persist();
      }
      container.querySelectorAll('.action-row').forEach((r) => r.classList.remove('drag-over'));
    });
  });
}

// ── Bind Events ───────────────────────────────────────────────────────────────
function bindEvents() {
  // Provider / model — save immediately on change
  document.getElementById('selection-indicator').addEventListener('change', () => {
    currentSettings.selectionIndicator = document.getElementById('selection-indicator').value;
    persist();
  });

  document.getElementById('provider').addEventListener('change', () => {
    currentSettings.provider = document.getElementById('provider').value;
    updateModelFieldVisibility();
    persist();
  });

  document.getElementById('gemini-model').addEventListener('change', () => {
    currentSettings.geminiModel = document.getElementById('gemini-model').value;
    persist();
  });

  // API key — debounced save while typing
  document.getElementById('api-key').addEventListener('input', () => {
    currentSettings.apiKey = document.getElementById('api-key').value.trim();
    persistDebounced();
  });

  document.getElementById('toggle-key-visibility').addEventListener('click', (e) => {
    const input = document.getElementById('api-key');
    const isPassword = input.type === 'password';
    input.type = isPassword ? 'text' : 'password';
    e.target.textContent = isPassword ? 'Hide' : 'Show';
  });

  document.getElementById('test-api-btn').addEventListener('click', testAPIConnection);
  document.getElementById('add-action-btn').addEventListener('click', addCustomAction);

  // Edit modal
  document.getElementById('edit-cancel-btn').addEventListener('click', closeEditModal);
  document.getElementById('edit-save-btn').addEventListener('click', saveEditModal);
  document.getElementById('edit-modal').addEventListener('click', (e) => {
    if (e.target === document.getElementById('edit-modal')) closeEditModal();
  });
}

// ── Custom Actions ────────────────────────────────────────────────────────────
function addCustomAction() {
  const icon = document.getElementById('new-icon').value.trim() || '✦';
  const name = document.getElementById('new-name').value.trim();
  const mode = document.getElementById('new-mode').value;
  const prompt = document.getElementById('new-prompt').value.trim();

  if (!name) { document.getElementById('new-name').focus(); return; }
  if (!prompt) { document.getElementById('new-prompt').focus(); return; }

  const id = 'custom_' + Date.now();
  currentSettings.customActions.push({ id, icon, name, mode, systemPrompt: prompt });
  currentSettings.actionOrder.push(id);

  document.getElementById('new-icon').value = '';
  document.getElementById('new-name').value = '';
  document.getElementById('new-mode').value = 'write';
  document.getElementById('new-prompt').value = '';

  renderActionsList();
  persist();
}

function deleteCustomAction(id) {
  currentSettings.customActions = currentSettings.customActions.filter((a) => a.id !== id);
  currentSettings.actionOrder = currentSettings.actionOrder.filter((x) => x !== id);
  currentSettings.disabledActions = currentSettings.disabledActions.filter((x) => x !== id);
  renderActionsList();
  persist();
}

// ── Edit Modal ────────────────────────────────────────────────────────────────
function openEditModal(id) {
  const action = currentSettings.customActions.find((a) => a.id === id);
  if (!action) return;
  editingActionId = id;
  document.getElementById('edit-icon').value = action.icon || '✦';
  document.getElementById('edit-name').value = action.name;
  document.getElementById('edit-mode').value = action.mode || 'write';
  document.getElementById('edit-prompt').value = action.systemPrompt;
  document.getElementById('edit-modal').style.display = 'flex';
}

function closeEditModal() {
  editingActionId = null;
  document.getElementById('edit-modal').style.display = 'none';
}

function saveEditModal() {
  if (!editingActionId) return;
  const action = currentSettings.customActions.find((a) => a.id === editingActionId);
  if (!action) return;

  action.icon = document.getElementById('edit-icon').value.trim() || '✦';
  action.name = document.getElementById('edit-name').value.trim();
  action.mode = document.getElementById('edit-mode').value;
  action.systemPrompt = document.getElementById('edit-prompt').value.trim();

  closeEditModal();
  renderActionsList();
  persist();
}

// ── Test API ──────────────────────────────────────────────────────────────────
async function testAPIConnection() {
  const provider = document.getElementById('provider').value;
  const apiKey = document.getElementById('api-key').value.trim();
  const geminiModel = document.getElementById('gemini-model').value;
  const resultEl = document.getElementById('test-result');

  resultEl.className = 'test-result';
  resultEl.textContent = '';

  const btn = document.getElementById('test-api-btn');
  btn.textContent = 'Testing…';
  btn.disabled = true;

  try {
    const result = provider === 'gemini'
      ? await testGemini(apiKey, geminiModel)
      : await testChatGPT(apiKey);
    resultEl.textContent = `✓ Connected! Response: "${result}"`;
    resultEl.className = 'test-result success';
  } catch (err) {
    resultEl.textContent = `✗ ${err.message}`;
    resultEl.className = 'test-result error';
  } finally {
    btn.textContent = 'Test Connection';
    btn.disabled = false;
  }
}

async function testGemini(apiKey, model = 'gemini-2.5-flash') {
  if (!apiKey) throw new Error('No API key provided.');
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`;
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ contents: [{ parts: [{ text: 'Say "OK" and nothing else.' }] }] }),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err?.error?.message || `HTTP ${res.status}`);
  }
  const data = await res.json();
  return data?.candidates?.[0]?.content?.parts?.[0]?.text?.trim() || '(empty)';
}

async function testChatGPT(apiKey) {
  if (!apiKey) throw new Error('No API key provided.');
  const res = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${apiKey}` },
    body: JSON.stringify({
      model: 'gpt-4o-mini',
      messages: [{ role: 'user', content: 'Say "OK" and nothing else.' }],
    }),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err?.error?.message || `HTTP ${res.status}`);
  }
  const data = await res.json();
  return data?.choices?.[0]?.message?.content?.trim() || '(empty)';
}

// ── Helpers ───────────────────────────────────────────────────────────────────
function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;')
    .replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}
