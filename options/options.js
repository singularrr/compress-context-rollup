import {
  applyTranslations,
  normalizeLanguage,
  translate
} from "../shared/i18n.js";

const fields = {
  language: document.getElementById("language"),
  contextBudgetTokens: document.getElementById("contextBudgetTokens"),
  recentTurnsCount: document.getElementById("recentTurnsCount"),
  summaryMode: document.getElementById("summaryMode"),
  targetSites: document.getElementById("targetSites"),
  autoRun: document.getElementById("autoRun"),
  apiEndpoint: document.getElementById("apiEndpoint"),
  apiModel: document.getElementById("apiModel"),
  apiKey: document.getElementById("apiKey"),
  redactSecrets: document.getElementById("redactSecrets")
};

const saveBtn = document.getElementById("saveBtn");
const saveStatus = document.getElementById("saveStatus");
let currentLanguage = "en";
let saveStatusTimer = null;

init();

async function init() {
  const response = await chrome.runtime.sendMessage({ type: "GET_SETTINGS" });
  const settings = response.settings;
  currentLanguage = normalizeLanguage(settings.language);

  fields.language.value = currentLanguage;
  fields.contextBudgetTokens.value = settings.contextBudgetTokens;
  fields.recentTurnsCount.value = settings.recentTurnsCount;
  fields.summaryMode.value = settings.summaryMode;
  fields.targetSites.value = (settings.targetSites || []).join("\n");
  fields.autoRun.checked = Boolean(settings.autoRun);
  fields.apiEndpoint.value = settings.apiEndpoint || "";
  fields.apiModel.value = settings.apiModel || "";
  fields.apiKey.value = settings.apiKey || "";
  fields.redactSecrets.checked = Boolean(settings.redactSecrets);

  applyPageTranslations(currentLanguage);
  bindEvents();
}

function bindEvents() {
  fields.language.addEventListener("change", async () => {
    const response = await chrome.runtime.sendMessage({
      type: "SAVE_SETTINGS",
      payload: {
        language: fields.language.value
      }
    });
    currentLanguage = normalizeLanguage(response.settings.language);
    fields.language.value = currentLanguage;
    applyPageTranslations(currentLanguage);
    showSaveStatus("statusLanguageUpdated");
  });

  saveBtn.addEventListener("click", async () => {
    await chrome.runtime.sendMessage({
      type: "SAVE_SETTINGS",
      payload: {
        language: fields.language.value,
        contextBudgetTokens: Number(fields.contextBudgetTokens.value),
        recentTurnsCount: Number(fields.recentTurnsCount.value),
        summaryMode: fields.summaryMode.value,
        targetSites: fields.targetSites.value.split("\n").map((item) => item.trim()).filter(Boolean),
        autoRun: fields.autoRun.checked,
        apiEndpoint: fields.apiEndpoint.value.trim(),
        apiModel: fields.apiModel.value.trim(),
        apiKey: fields.apiKey.value.trim(),
        redactSecrets: fields.redactSecrets.checked
      }
    });

    currentLanguage = normalizeLanguage(fields.language.value);
    applyPageTranslations(currentLanguage);
    showSaveStatus("statusSaved");
  });
}

function applyPageTranslations(language) {
  currentLanguage = applyTranslations(document, language);
  fields.language.value = currentLanguage;
}

function showSaveStatus(key) {
  saveStatus.textContent = translate(currentLanguage, key);
  window.clearTimeout(saveStatusTimer);
  saveStatusTimer = window.setTimeout(() => {
    saveStatus.textContent = "";
  }, 1500);
}
