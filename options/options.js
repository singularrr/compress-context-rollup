const fields = {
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

init();

async function init() {
  const response = await chrome.runtime.sendMessage({ type: "GET_SETTINGS" });
  const settings = response.settings;

  fields.contextBudgetTokens.value = settings.contextBudgetTokens;
  fields.recentTurnsCount.value = settings.recentTurnsCount;
  fields.summaryMode.value = settings.summaryMode;
  fields.targetSites.value = (settings.targetSites || []).join("\n");
  fields.autoRun.checked = Boolean(settings.autoRun);
  fields.apiEndpoint.value = settings.apiEndpoint || "";
  fields.apiModel.value = settings.apiModel || "";
  fields.apiKey.value = settings.apiKey || "";
  fields.redactSecrets.checked = Boolean(settings.redactSecrets);
}

saveBtn.addEventListener("click", async () => {
  await chrome.runtime.sendMessage({
    type: "SAVE_SETTINGS",
    payload: {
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

  saveStatus.textContent = "Saved.";
  window.setTimeout(() => {
    saveStatus.textContent = "";
  }, 1500);
});
