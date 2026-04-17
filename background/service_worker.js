import {
  buildContextCard,
  buildRollingSummary,
  createEmptySummaryState,
  mergePinnedItems
} from "../shared/summarizer.js";

const DEFAULT_SETTINGS = {
  contextBudgetTokens: 1200,
  recentTurnsCount: 4,
  summaryMode: "local",
  autoRun: false,
  apiProvider: "openai-compatible",
  apiEndpoint: "",
  apiModel: "",
  apiKey: "",
  targetSites: ["chat.openai.com", "chatgpt.com", "claude.ai", "gemini.google.com"],
  redactSecrets: true
};

const DEFAULT_SESSION = {
  pageUrl: "",
  title: "",
  updatedAt: "",
  messages: [],
  pinnedMessageIds: [],
  summaryState: createEmptySummaryState()
};

chrome.runtime.onInstalled.addListener(async () => {
  const { settings } = await chrome.storage.local.get(["settings"]);
  if (!settings) {
    await chrome.storage.local.set({ settings: DEFAULT_SETTINGS });
  }
});

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  handleMessage(message, sender)
    .then((result) => sendResponse({ ok: true, ...result }))
    .catch((error) => {
      sendResponse({
        ok: false,
        error: error instanceof Error ? error.message : String(error)
      });
    });

  return true;
});

async function handleMessage(message, sender) {
  switch (message.type) {
    case "UPSERT_CAPTURED_MESSAGES":
      return upsertCapturedMessages(message.payload, sender);
    case "GET_ACTIVE_SESSION":
      return getActiveSession(message.pageUrl || sender.tab?.url || "");
    case "GENERATE_CONTEXT_CARD":
      return generateContextCard(message.payload);
    case "PIN_MESSAGE":
      return pinMessage(message.payload);
    case "UNPIN_MESSAGE":
      return unpinMessage(message.payload);
    case "SAVE_SETTINGS":
      await chrome.storage.local.set({ settings: { ...DEFAULT_SETTINGS, ...message.payload } });
      return { settings: await getSettings() };
    case "GET_SETTINGS":
      return { settings: await getSettings() };
    case "CLEAR_SESSION":
      return clearSession(message.pageUrl);
    default:
      throw new Error(`Unknown message type: ${message.type}`);
  }
}

async function getSettings() {
  const { settings } = await chrome.storage.local.get(["settings"]);
  return { ...DEFAULT_SETTINGS, ...(settings || {}) };
}

async function getSessionMap() {
  const { sessions } = await chrome.storage.local.get(["sessions"]);
  return sessions || {};
}

async function saveSessionMap(sessions) {
  await chrome.storage.local.set({ sessions });
}

function getSessionKey(pageUrl) {
  try {
    const url = new URL(pageUrl);
    return `${url.origin}${url.pathname}`;
  } catch {
    return pageUrl || "unknown-page";
  }
}

async function getActiveSession(pageUrl) {
  const sessions = await getSessionMap();
  const key = getSessionKey(pageUrl);
  return {
    session: sessions[key] || {
      ...DEFAULT_SESSION,
      pageUrl
    }
  };
}

async function upsertCapturedMessages(payload, sender) {
  const settings = await getSettings();
  const sessions = await getSessionMap();
  const pageUrl = payload.pageUrl || sender.tab?.url || "";
  const key = getSessionKey(pageUrl);
  const existing = sessions[key] || {
    ...DEFAULT_SESSION,
    pageUrl,
    title: payload.title || sender.tab?.title || ""
  };

  const mergedMessages = mergeMessages(existing.messages, payload.messages || []);
  const pinnedMessages = mergePinnedItems(mergedMessages, existing.pinnedMessageIds);
  const summaryState = buildRollingSummary({
    previousState: existing.summaryState || createEmptySummaryState(),
    messages: mergedMessages,
    pinnedMessageIds: pinnedMessages,
    recentTurnsCount: settings.recentTurnsCount,
    tokenBudget: settings.contextBudgetTokens
  });

  sessions[key] = {
    ...existing,
    title: payload.title || existing.title,
    pageUrl,
    updatedAt: new Date().toISOString(),
    messages: mergedMessages,
    pinnedMessageIds: pinnedMessages,
    summaryState
  };

  await saveSessionMap(sessions);
  return { session: sessions[key] };
}

async function generateContextCard(payload) {
  const settings = await getSettings();
  const sessions = await getSessionMap();
  const key = getSessionKey(payload.pageUrl);
  const session = sessions[key];

  if (!session) {
    throw new Error("No captured session found for this page.");
  }

  const card = await buildContextCard({
    session,
    settings,
    mode: payload.mode || settings.summaryMode
  });

  sessions[key] = {
    ...session,
    lastGeneratedCard: card,
    updatedAt: new Date().toISOString()
  };

  await saveSessionMap(sessions);
  return { card, session: sessions[key] };
}

async function pinMessage(payload) {
  const sessions = await getSessionMap();
  const key = getSessionKey(payload.pageUrl);
  const session = sessions[key];

  if (!session) {
    throw new Error("Session not found.");
  }

  const nextPinned = mergePinnedItems(session.messages, [...session.pinnedMessageIds, payload.messageId]);
  session.pinnedMessageIds = nextPinned;
  sessions[key] = session;
  await saveSessionMap(sessions);
  return { session };
}

async function unpinMessage(payload) {
  const sessions = await getSessionMap();
  const key = getSessionKey(payload.pageUrl);
  const session = sessions[key];

  if (!session) {
    throw new Error("Session not found.");
  }

  session.pinnedMessageIds = session.pinnedMessageIds.filter((id) => id !== payload.messageId);
  sessions[key] = session;
  await saveSessionMap(sessions);
  return { session };
}

async function clearSession(pageUrl) {
  const sessions = await getSessionMap();
  const key = getSessionKey(pageUrl);
  delete sessions[key];
  await saveSessionMap(sessions);
  return { cleared: true };
}

function mergeMessages(existingMessages, incomingMessages) {
  const map = new Map();

  for (const message of existingMessages) {
    map.set(message.id, message);
  }

  for (const message of incomingMessages) {
    map.set(message.id, {
      ...message,
      text: sanitizeText(message.text),
      updatedAt: message.updatedAt || new Date().toISOString()
    });
  }

  return [...map.values()].sort((a, b) => {
    const aOrder = Number.isFinite(a.order) ? a.order : 0;
    const bOrder = Number.isFinite(b.order) ? b.order : 0;
    return aOrder - bOrder;
  });
}

function sanitizeText(text) {
  return String(text || "")
    .replace(/\s+\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}
