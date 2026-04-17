const captureBtn = document.getElementById("captureBtn");
const selectionBtn = document.getElementById("selectionBtn");
const generateBtn = document.getElementById("generateBtn");
const copyBtn = document.getElementById("copyBtn");
const openOptionsBtn = document.getElementById("openOptionsBtn");
const clearBtn = document.getElementById("clearBtn");
const output = document.getElementById("cardOutput");
const statusText = document.getElementById("statusText");
const recentTurnsInput = document.getElementById("recentTurnsCount");
const tokenBudgetInput = document.getElementById("contextBudgetTokens");
const summaryModeSelect = document.getElementById("summaryMode");

let activeTab = null;

init();

async function init() {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  activeTab = tab;

  const { settings } = await chrome.runtime.sendMessage({ type: "GET_SETTINGS" });
  recentTurnsInput.value = settings.recentTurnsCount;
  tokenBudgetInput.value = settings.contextBudgetTokens;
  summaryModeSelect.value = settings.summaryMode;

  bindEvents();
  await refreshSession();
}

function bindEvents() {
  captureBtn.addEventListener("click", async () => {
    setStatus("Capturing page conversation...");
    await chrome.tabs.sendMessage(activeTab.id, { type: "CAPTURE_PAGE_NOW" });
    await refreshSession();
  });

  selectionBtn.addEventListener("click", async () => {
    setStatus("Using selected text...");
    const response = await chrome.tabs.sendMessage(activeTab.id, { type: "GET_SELECTION_SUMMARY_INPUT" });
    await chrome.runtime.sendMessage({
      type: "UPSERT_CAPTURED_MESSAGES",
      payload: {
        pageUrl: response.payload.pageUrl,
        title: response.payload.title,
        messages: [
          {
            id: `selection-${Date.now()}`,
            role: "user",
            text: response.payload.selectionText || "No selected text found.",
            order: Date.now()
          }
        ]
      }
    });
    await refreshSession();
  });

  generateBtn.addEventListener("click", async () => {
    await saveInlineSettings();
    setStatus("Generating Context Card...");
    const response = await chrome.runtime.sendMessage({
      type: "GENERATE_CONTEXT_CARD",
      payload: {
        pageUrl: activeTab.url,
        mode: summaryModeSelect.value
      }
    });
    output.value = response.card;
    setStatus("Context Card ready.");
  });

  copyBtn.addEventListener("click", async (event) => {
    event.preventDefault();
    await navigator.clipboard.writeText(output.value);
    setStatus("Copied to clipboard.");
  });

  openOptionsBtn.addEventListener("click", (event) => {
    event.preventDefault();
    chrome.runtime.openOptionsPage();
  });

  clearBtn.addEventListener("click", async () => {
    await chrome.runtime.sendMessage({
      type: "CLEAR_SESSION",
      pageUrl: activeTab.url
    });
    output.value = "";
    setStatus("Cleared stored session for this page.");
  });
}

async function saveInlineSettings() {
  await chrome.runtime.sendMessage({
    type: "SAVE_SETTINGS",
    payload: {
      recentTurnsCount: Number(recentTurnsInput.value),
      contextBudgetTokens: Number(tokenBudgetInput.value),
      summaryMode: summaryModeSelect.value
    }
  });
}

async function refreshSession() {
  const response = await chrome.runtime.sendMessage({
    type: "GET_ACTIVE_SESSION",
    pageUrl: activeTab?.url
  });

  const session = response.session;
  const count = session.messages?.length || 0;
  setStatus(`Captured ${count} messages from this page.`);
  if (session.lastGeneratedCard) {
    output.value = session.lastGeneratedCard;
  }
}

function setStatus(text) {
  statusText.textContent = text;
}
