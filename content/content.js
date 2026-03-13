(() => {
  // ── State ──────────────────────────────────────────────────────────────────
  let dot = null;
  let menu = null;
  let currentSelection = null;
  let currentRange = null;

  // ── Assets ──────────────────────────────────────────────────────────────────
  const ICON_URL_16 = chrome.runtime.getURL("icons/icon16.png");
  const ICON_URL_48 = chrome.runtime.getURL("icons/icon48.png");

  const ICON_BACK = `<svg viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg">
    <path d="M10 3L5 8L10 13" stroke="currentColor" stroke-width="2"
      stroke-linecap="round" stroke-linejoin="round"/>
  </svg>`;

  const ICON_SETTINGS = `<svg viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg">
    <circle cx="8" cy="8" r="2.2" stroke="currentColor" stroke-width="1.5"/>
    <path d="M8 1.5V3M8 13V14.5M14.5 8H13M3 8H1.5M12.4 3.6L11.4 4.6M4.6 11.4L3.6 12.4M12.4 12.4L11.4 11.4M4.6 4.6L3.6 3.6"
      stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>
  </svg>`;

  const MENU_HEADER = (previewText) => `
    <div class="ai-menu-header">
      <img class="ai-menu-logo" src="${ICON_URL_48}" alt="SelectAI" />
      <span class="ai-menu-brand">SelectAI</span>
      ${
        previewText
          ? `<span class="ai-menu-preview">${escapeHtml(
              previewText.slice(0, 28)
            )}${previewText.length > 28 ? "…" : ""}</span>`
          : ""
      }
    </div>
  `;

  // ── Dot ─────────────────────────────────────────────────────────────────────
  function createDot() {
    const el = document.createElement("div");
    el.id = "ai-selection-dot";
    el.innerHTML = `<img src="${ICON_URL_16}" alt="" />`;

    el.addEventListener("mousedown", (e) => {
      e.preventDefault();
      e.stopPropagation();
    });
    el.addEventListener("click", (e) => {
      e.preventDefault();
      e.stopPropagation();
      openMenu();
    });
    document.documentElement.appendChild(el);
    return el;
  }

  function showDot(x, y) {
    if (!dot) dot = createDot();
    dot.style.left = `${x}px`;
    dot.style.top = `${y}px`;
    dot.style.display = "flex";
  }

  function hideDot() {
    if (dot) dot.style.display = "none";
  }

  // ── Wide Cursor ────────────────────────────────────────────────────────────
  let cursorEl = null;

  function createCursor() {
    const el = document.createElement("div");
    el.id = "ai-selection-cursor";
    el.setAttribute("aria-label", "SelectAI");

    el.addEventListener("mousedown", (e) => {
      e.preventDefault();
      e.stopPropagation();
    });
    el.addEventListener("click", (e) => {
      e.preventDefault();
      e.stopPropagation();
      openMenu();
    });
    document.documentElement.appendChild(el);
    return el;
  }

  function showCursor(x, y, height) {
    if (!cursorEl) cursorEl = createCursor();
    cursorEl.style.left = `${x}px`;
    cursorEl.style.top = `${y}px`;
    cursorEl.style.height = `${Math.max(16, height || 20)}px`;
    cursorEl.style.display = "block";
  }

  function hideCursor() {
    if (cursorEl) cursorEl.style.display = "none";
  }

  function hideSelectionIndicator() {
    hideDot();
    hideCursor();
  }

  // ── Menu ────────────────────────────────────────────────────────────────────
  function removeMenu() {
    if (menu) {
      menu.remove();
      menu = null;
    }
  }

  async function openMenu() {
    removeMenu();
    hideSelectionIndicator();

    menu = document.createElement("div");
    menu.id = "ai-selection-menu";
    const anchorX = dot ? parseInt(dot.style.left) : (cursorEl ? parseInt(cursorEl.style.left) : 0);
    const anchorY = dot ? parseInt(dot.style.top) : (cursorEl ? parseInt(cursorEl.style.top) : 0);
    positionElement(menu, anchorX, anchorY);
    document.documentElement.appendChild(menu);

    menu.innerHTML = `
      ${MENU_HEADER(currentSelection)}
      <div class="ai-loading-row"><div class="ai-spinner"></div>Loading…</div>
    `;

    try {
      chrome.runtime.sendMessage({ type: "GET_ACTIONS" }, (response) => {
        if (chrome.runtime.lastError || !response?.success) {
          showMenuError("Failed to load actions.");
          return;
        }
        renderActionList(response.actions);
      });
    } catch (_) {
      showMenuError("Extension was reloaded — please refresh the page.");
    }
  }

  function showMenuError(msg) {
    if (!menu) return;
    menu.innerHTML = `
      ${MENU_HEADER(currentSelection)}
      <div class="ai-error-row">${escapeHtml(msg)}</div>
    `;
  }

  function renderActionList(actions) {
    if (!menu) return;

    if (!actions || actions.length === 0) {
      menu.innerHTML = `
        ${MENU_HEADER(currentSelection)}
        <div class="ai-error-row">
          No actions enabled. <a id="ai-open-settings">Open settings →</a>
        </div>
      `;
      menu
        .querySelector("#ai-open-settings")
        ?.addEventListener("click", openSettings);
      return;
    }

    const list = document.createElement("div");
    list.className = "ai-action-list";
    for (const action of actions) {
      const item = document.createElement("div");
      item.className = "ai-action-item";
      item.innerHTML = `
        <span class="ai-action-icon">${action.icon || "✦"}</span>
        <span class="ai-action-label">${escapeHtml(action.name)}</span>
      `;
      item.addEventListener("click", () => runAction(action));
      list.appendChild(item);
    }

    // Custom on-the-fly action
    const customItem = document.createElement("div");
    customItem.className = "ai-action-item ai-custom-trigger";
    customItem.innerHTML = `
      <span class="ai-action-icon">🤖</span>
      <span class="ai-action-label">Custom prompt…</span>
    `;
    customItem.addEventListener("click", () => showCustomInput());
    list.appendChild(customItem);

    const footer = document.createElement("div");
    footer.className = "ai-menu-footer";
    footer.innerHTML = `
      <div class="ai-settings-link" id="ai-settings-link">
        ${ICON_SETTINGS}<span>Settings</span>
      </div>
    `;
    footer
      .querySelector("#ai-settings-link")
      .addEventListener("click", openSettings);

    menu.innerHTML = MENU_HEADER(currentSelection);
    menu.appendChild(list);
    menu.appendChild(footer);
  }

  function showCustomInput() {
    if (!menu) return;
    menu.innerHTML = `
      ${MENU_HEADER(currentSelection)}
      <div class="ai-custom-form">
        <textarea class="ai-custom-textarea" id="ai-custom-input" placeholder="What do you want to do with this text? (Cmd+Enter to run)"></textarea>
        <div class="ai-custom-actions">
          <button class="ai-btn" id="ai-custom-back">Back</button>
          <button class="ai-btn ai-btn-primary" id="ai-custom-send">Run</button>
        </div>
      </div>
    `;
    const textarea = menu.querySelector("#ai-custom-input");
    textarea.focus();
    menu
      .querySelector("#ai-custom-back")
      .addEventListener("click", () => openMenu());
    menu.querySelector("#ai-custom-send").addEventListener("click", () => {
      const prompt = textarea.value.trim();
      if (prompt)
        runAction({
          id: "custom",
          name: "Custom",
          icon: "✏️",
          mode: "write",
          systemPrompt: prompt,
        });
    });
    textarea.addEventListener("keydown", (e) => {
      if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) {
        const prompt = textarea.value.trim();
        if (prompt)
          runAction({
            id: "custom",
            name: "Custom",
            icon: "✏️",
            mode: "write",
            systemPrompt: prompt,
          });
      }
    });
  }

  // ── Run Action ──────────────────────────────────────────────────────────────
  // activeSystemPrompt tracks the system prompt across refinements
  let activeSystemPrompt = "";

  function runAction(action) {
    const selectedText = currentSelection;
    if (!selectedText) return;

    activeSystemPrompt = action.systemPrompt.replace("{{text}}", selectedText);
    showLoading(action);

    try {
      chrome.runtime.sendMessage(
        {
          type: "AI_REQUEST",
          systemPrompt: activeSystemPrompt,
          userText: selectedText,
          history: [],
        },
        (response) => {
          if (chrome.runtime.lastError) {
            showResultError(
              "Extension was reloaded — please refresh the page.",
              action
            );
            return;
          }
          if (!response?.success) {
            showResultError(response?.error || "Unknown error.", action);
            return;
          }
          const history = [
            { role: "user", content: selectedText },
            { role: "model", content: response.result },
          ];
          showResult(action, response.result, history);
        }
      );
    } catch (_) {
      showResultError(
        "Extension was reloaded — please refresh the page.",
        action
      );
    }
  }

  function refineAction(action, refinement, history) {
    showLoading(action, "Refining");
    try {
      chrome.runtime.sendMessage(
        {
          type: "AI_REQUEST",
          systemPrompt: activeSystemPrompt,
          userText: refinement,
          history,
        },
        (response) => {
          if (chrome.runtime.lastError) {
            showResultError(
              "Extension was reloaded — please refresh the page.",
              action
            );
            return;
          }
          if (!response?.success) {
            showResultError(response?.error || "Unknown error.", action);
            return;
          }
          const nextHistory = [
            ...history,
            { role: "user", content: refinement },
            { role: "model", content: response.result },
          ];
          showResult(action, response.result, nextHistory);
        }
      );
    } catch (_) {
      showResultError(
        "Extension was reloaded — please refresh the page.",
        action
      );
    }
  }

  function showLoading(action, verb = null) {
    if (!menu) return;
    menu.innerHTML = `
      <div class="ai-result-panel">
        <div class="ai-result-header">
          <div class="ai-result-back" id="ai-back-btn">${ICON_BACK}</div>
          <div class="ai-result-title">${escapeHtml(action.name)}</div>
        </div>
        <div class="ai-loading-row">
          <div class="ai-spinner"></div>${escapeHtml(verb || action.name)}…
        </div>
      </div>
    `;
    menu
      .querySelector("#ai-back-btn")
      .addEventListener("click", () => openMenu());
  }

  function showResultError(msg, action) {
    if (!menu) return;
    menu.innerHTML = `
      <div class="ai-result-panel">
        <div class="ai-result-header">
          <div class="ai-result-back" id="ai-back-btn">${ICON_BACK}</div>
          <div class="ai-result-title">${escapeHtml(action.name)}</div>
        </div>
        <div class="ai-error-row">${escapeHtml(msg)}</div>
      </div>
    `;
    menu
      .querySelector("#ai-back-btn")
      .addEventListener("click", () => openMenu());
  }

  function showResult(action, resultText, history = []) {
    if (!menu) return;
    const isWrite = action.mode === "write";
    menu.innerHTML = `
      <div class="ai-result-panel">
        <div class="ai-result-header">
          <div class="ai-result-back" id="ai-back-btn">${ICON_BACK}</div>
          <div class="ai-result-title">${escapeHtml(action.name)}</div>
        </div>
        <div class="ai-result-text">${escapeHtml(resultText)}</div>
        <div class="ai-result-actions">
          <button class="ai-btn" id="ai-copy-btn">Copy</button>
          ${
            isWrite
              ? `<button class="ai-btn ai-btn-primary" id="ai-apply-btn">Apply</button>`
              : ""
          }
        </div>
        <div class="ai-refine-row">
          <input class="ai-refine-input" id="ai-refine-input" type="text" placeholder="Refine… (e.g. make it shorter)" />
          <button class="ai-refine-send" id="ai-refine-send" title="Refine">→</button>
        </div>
      </div>
    `;
    menu
      .querySelector("#ai-back-btn")
      .addEventListener("click", () => openMenu());
    menu.querySelector("#ai-copy-btn").addEventListener("click", () => {
      navigator.clipboard.writeText(resultText).then(() => {
        const btn = menu?.querySelector("#ai-copy-btn");
        if (btn) {
          btn.textContent = "Copied!";
          setTimeout(() => {
            if (btn) btn.textContent = "Copy";
          }, 1500);
        }
      });
    });
    if (isWrite) {
      menu.querySelector("#ai-apply-btn").addEventListener("click", () => {
        applyText(resultText);
        removeMenu();
      });
    }
    const refineInput = menu.querySelector("#ai-refine-input");
    menu.querySelector("#ai-refine-send").addEventListener("click", () => {
      const text = refineInput.value.trim();
      if (text) refineAction(action, text, history);
    });
    refineInput.addEventListener("keydown", (e) => {
      if (e.key === "Enter") {
        const text = refineInput.value.trim();
        if (text) refineAction(action, text, history);
      }
    });
  }

  // ── Apply Text ──────────────────────────────────────────────────────────────
  function applyText(text) {
    const activeEl = document.activeElement;
    const isEditable =
      activeEl &&
      (activeEl.tagName === "INPUT" ||
        activeEl.tagName === "TEXTAREA" ||
        activeEl.isContentEditable);
    if (isEditable) {
      document.execCommand("insertText", false, text);
    } else if (currentRange) {
      const sel = window.getSelection();
      sel.removeAllRanges();
      sel.addRange(currentRange);
      try {
        currentRange.deleteContents();
        currentRange.insertNode(document.createTextNode(text));
        sel.removeAllRanges();
      } catch (_) {
        navigator.clipboard.writeText(text);
      }
    }
  }

  // ── Positioning ─────────────────────────────────────────────────────────────
  function positionElement(el, x, y) {
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const elW = 236;
    const elH = 320;
    let left = x + 8;
    let top = y + 8;
    if (left + elW > vw - 10) left = vw - elW - 10;
    if (top + elH > vh - 10) top = y - elH - 8;
    if (left < 10) left = 10;
    if (top < 10) top = 10;
    el.style.left = `${left}px`;
    el.style.top = `${top}px`;
  }

  // ── Settings ─────────────────────────────────────────────────────────────────
  function openSettings() {
    chrome.runtime.openOptionsPage?.();
    removeMenu();
  }

  // ── Context menu result from background ──────────────────────────────────────
  chrome.runtime.onMessage.addListener((message) => {
    if (message.type !== "LUMEN_CONTEXT_RESULT") return;

    // Ensure there's a menu card anchored near the cursor / last dot position
    if (!menu) {
      menu = document.createElement("div");
      menu.id = "ai-selection-menu";
      positionElement(menu, lastMouseX + 8, lastMouseY + 8);
      document.documentElement.appendChild(menu);
    }

    if (message.error) {
      showResultError(message.error, message.action);
    } else {
      showResult(message.action, message.result);
    }
  });

  // ── Selection Detection ──────────────────────────────────────────────────────
  let lastMouseX = 0;
  let lastMouseY = 0;

  async function getSelectionIndicatorSetting() {
    const { settings } = await new Promise((r) =>
      chrome.storage.local.get(["settings"], (res) => r(res))
    );
    const v = settings?.selectionIndicator;
    if (v) return v;
    if (settings?.showBubbleOnSelection === false) return "none";
    return "cursor";
  }

  function getSelectionEndPosition() {
    try {
      const sel = window.getSelection();
      currentRange = sel?.rangeCount > 0 ? sel.getRangeAt(0).cloneRange() : null;
      const rect = currentRange?.getBoundingClientRect();
      if (rect && rect.width > 0) {
        return { x: rect.right, y: rect.top, height: rect.height };
      }
    } catch (_) {}
    return { x: lastMouseX, y: lastMouseY, height: 20 };
  }

  function showBubbleIndicator(pos) {
    showDot(pos.x + 6, pos.y + pos.height + 6);
  }

  function showCursorIndicator(pos) {
    showCursor(pos.x + 2, pos.y, pos.height);
  }

  function showSelectionIndicator(indicatorType, pos) {
    if (indicatorType === "bubble") showBubbleIndicator(pos);
    else if (indicatorType === "cursor") showCursorIndicator(pos);
  }

  // capture:true on mousemove/mouseup/mousedown so GDocs' stopPropagation() doesn't swallow them
  document.addEventListener(
    "mousemove",
    (e) => {
      lastMouseX = e.clientX;
      lastMouseY = e.clientY;
    },
    true
  );

  document.addEventListener(
    "mouseup",
    async (e) => {
      if (e.target?.closest?.("#ai-selection-dot, #ai-selection-cursor, #ai-selection-menu"))
        return;

      // GDocs selection overlay updates happen after mouseup — wait a tick
      await new Promise((r) => setTimeout(r, 50));

      const text = await SelectionDetector.getSelection();
      if (text) {
        currentSelection = text;
        const indicatorType = await getSelectionIndicatorSetting();
        if (indicatorType !== "none") {
          const pos = getSelectionEndPosition();
          showSelectionIndicator(indicatorType, pos);
        }
      } else {
        hideSelectionIndicator();
        removeMenu();
        currentSelection = null;
        currentRange = null;
      }
    },
    true
  ); // capture phase

  document.addEventListener("mousedown", (e) => {
    if (e.target?.closest?.("#ai-selection-dot, #ai-selection-cursor, #ai-selection-menu")) return;
    hideSelectionIndicator();
    removeMenu();
  });

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      hideSelectionIndicator();
      removeMenu();
    }
  });

  // ── Helpers ──────────────────────────────────────────────────────────────────
  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }
})();
