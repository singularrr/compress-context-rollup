import {
  applyTranslations,
  normalizeLanguage,
  translate
} from "../shared/i18n.js";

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
const languageSelect = document.getElementById("languageSelect");

let activeTab = null;
let currentLanguage = "en";
let lastStatus = {
  key: "waitingForCapture",
  replacements: {}
};

init();

async function init() {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  activeTab = tab;

  const { settings } = await chrome.runtime.sendMessage({ type: "GET_SETTINGS" });
  currentLanguage = normalizeLanguage(settings.language);
  recentTurnsInput.value = settings.recentTurnsCount;
  tokenBudgetInput.value = settings.contextBudgetTokens;
  summaryModeSelect.value = settings.summaryMode;
  languageSelect.value = currentLanguage;

  applyPopupTranslations(currentLanguage);

  bindEvents();
  await refreshSession();
}

function bindEvents() {
  captureBtn.addEventListener("click", async () => {
    setStatus("statusCapturingPageConversation");
    await chrome.tabs.sendMessage(activeTab.id, { type: "CAPTURE_PAGE_NOW" });
    await refreshSession();
  });

  selectionBtn.addEventListener("click", async () => {
    setStatus("statusUsingSelectedText");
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
            text: response.payload.selectionText || translate(currentLanguage, "noSelectedTextFound"),
            order: Date.now()
          }
        ]
      }
    });
    await refreshSession();
  });

  generateBtn.addEventListener("click", async () => {
    await saveInlineSettings();
    setStatus("statusGeneratingContextCard");
    const response = await chrome.runtime.sendMessage({
      type: "GENERATE_CONTEXT_CARD",
      payload: {
        pageUrl: activeTab.url,
        mode: summaryModeSelect.value
      }
    });
    output.value = response.card;
    setStatus("statusContextCardReady");
  });

  copyBtn.addEventListener("click", async (event) => {
    event.preventDefault();
    await navigator.clipboard.writeText(output.value);
    setStatus("statusCopiedToClipboard");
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
    setStatus("statusClearedStoredSession");
  });

  languageSelect.addEventListener("change", async () => {
    const { settings } = await chrome.runtime.sendMessage({
      type: "SAVE_SETTINGS",
      payload: {
        language: languageSelect.value
      }
    });
    applyPopupTranslations(settings.language);
    await refreshSession();
  });
}

async function saveInlineSettings() {
  await chrome.runtime.sendMessage({
    type: "SAVE_SETTINGS",
    payload: {
      recentTurnsCount: Number(recentTurnsInput.value),
      contextBudgetTokens: Number(tokenBudgetInput.value),
      summaryMode: summaryModeSelect.value,
      language: languageSelect.value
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
  setStatus("statusCapturedMessages", { count });
  if (session.lastGeneratedCard) {
    output.value = session.lastGeneratedCard;
  }
}

function applyPopupTranslations(language) {
  currentLanguage = applyTranslations(document, language);
  languageSelect.value = currentLanguage;
  statusText.textContent = translate(currentLanguage, lastStatus.key, lastStatus.replacements);
}

function setStatus(key, replacements = {}) {
  lastStatus = { key, replacements };
  statusText.textContent = translate(currentLanguage, key, replacements);
}
