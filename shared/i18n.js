export const DEFAULT_LANGUAGE = "en";

const LANGUAGE_ALIASES = {
  en: "en",
  "en-us": "en",
  "en-gb": "en",
  zh: "zh-CN",
  "zh-cn": "zh-CN",
  "zh-hans": "zh-CN",
  "zh-sg": "zh-CN"
};

const TRANSLATIONS = {
  en: {
    popupDocumentTitle: "Context Rollup",
    optionsDocumentTitle: "Context Rollup Options",
    appName: "Context Rollup",
    popupTagline: "Compress long chats into a structured card.",
    captureCurrentPage: "Capture Current Page",
    useSelection: "Use Selection",
    generateCard: "Generate Card",
    recentTurns: "Recent turns",
    budget: "Budget",
    mode: "Mode",
    localMode: "Local",
    apiMode: "API",
    waitingForCapture: "Waiting for capture...",
    generatedCardPlaceholder: "Generated Context Card will appear here.",
    copy: "Copy",
    options: "Options",
    clear: "Clear",
    languageLabel: "Language",
    languageOptionEnglish: "English",
    languageOptionChinese: "Simplified Chinese",
    statusCapturingPageConversation: "Capturing page conversation...",
    statusUsingSelectedText: "Using selected text...",
    statusGeneratingContextCard: "Generating Context Card...",
    statusContextCardReady: "Context Card ready.",
    statusCopiedToClipboard: "Copied to clipboard.",
    statusClearedStoredSession: "Cleared stored session for this page.",
    statusCapturedMessages: "Captured {count} messages from this page.",
    noSelectedTextFound: "No selected text found.",
    optionsHeading: "Context Rollup Options",
    optionsTagline: "Configure local rollup behavior and optional API-based abstractive summarization.",
    coreSettings: "Core Settings",
    contextBudgetTokens: "Context budget (tokens)",
    keepLastNTurnsVerbatim: "Keep last N turns verbatim",
    defaultMode: "Default mode",
    targetSites: "Target sites (one per line)",
    autoCaptureWhenDomChanges: "Auto-capture when DOM changes",
    optionalApi: "Optional API",
    apiEndpoint: "API endpoint",
    apiModel: "API model",
    apiKey: "API key",
    redactSecretsBeforeExternalApiCalls: "Redact obvious secrets before external API calls",
    saveSettings: "Save Settings",
    statusSaved: "Saved.",
    statusLanguageUpdated: "Language updated.",
    placeholderApiEndpoint: "https://api.example.com/v1/chat/completions",
    placeholderApiModel: "gpt-4.1-mini or compatible model",
    placeholderApiKey: "Stored in chrome.storage.local",
    cardTitle: "Context Card",
    cardSource: "Source: {title} ({url})",
    cardGenerated: "Generated: {generatedAt}",
    cardGoal: "Goal",
    cardKeyFacts: "Key Facts",
    cardDecisions: "Decisions",
    cardOpenQuestions: "Open Questions",
    cardConstraints: "Constraints",
    cardGlossaryEntities: "Glossary / Entities",
    cardPinnedMessages: "Pinned Messages",
    cardRecentTurnsVerbatim: "Recent Turns (Verbatim)",
    cardWarnings: "Warnings",
    cardUntitled: "Untitled",
    cardUnknown: "unknown",
    cardNotExplicitlyStated: "Not explicitly stated.",
    cardNone: "None",
    needsConfirmation: "Needs confirmation",
    inferGoalFallback: "Continue the task using the compressed context below.",
    apiSummaryFailedFallback: "API summary failed, fell back to local mode: {message}",
    roleUser: "user",
    roleAssistant: "assistant",
    roleSelection: "selection",
    roleSystem: "system"
  },
  "zh-CN": {
    popupDocumentTitle: "Context Rollup",
    optionsDocumentTitle: "Context Rollup 设置",
    appName: "Context Rollup",
    popupTagline: "将长对话压缩成结构化卡片。",
    captureCurrentPage: "抓取当前页面",
    useSelection: "使用选中文本",
    generateCard: "生成卡片",
    recentTurns: "最近轮次",
    budget: "预算",
    mode: "模式",
    localMode: "本地",
    apiMode: "API",
    waitingForCapture: "等待抓取...",
    generatedCardPlaceholder: "生成的 Context Card 会显示在这里。",
    copy: "复制",
    options: "设置",
    clear: "清除",
    languageLabel: "语言",
    languageOptionEnglish: "English",
    languageOptionChinese: "简体中文",
    statusCapturingPageConversation: "正在抓取页面对话...",
    statusUsingSelectedText: "正在使用选中文本...",
    statusGeneratingContextCard: "正在生成 Context Card...",
    statusContextCardReady: "Context Card 已生成。",
    statusCopiedToClipboard: "已复制到剪贴板。",
    statusClearedStoredSession: "已清除此页面的存储会话。",
    statusCapturedMessages: "已从当前页面抓取 {count} 条消息。",
    noSelectedTextFound: "未找到选中文本。",
    optionsHeading: "Context Rollup 设置",
    optionsTagline: "配置本地压缩行为，以及可选的 API 抽象摘要。",
    coreSettings: "核心设置",
    contextBudgetTokens: "上下文预算（tokens）",
    keepLastNTurnsVerbatim: "保留最近 N 轮原文",
    defaultMode: "默认模式",
    targetSites: "目标站点（每行一个）",
    autoCaptureWhenDomChanges: "DOM 变化时自动抓取",
    optionalApi: "可选 API",
    apiEndpoint: "API 地址",
    apiModel: "API 模型",
    apiKey: "API 密钥",
    redactSecretsBeforeExternalApiCalls: "在调用外部 API 前自动打码明显的敏感信息",
    saveSettings: "保存设置",
    statusSaved: "已保存。",
    statusLanguageUpdated: "语言已更新。",
    placeholderApiEndpoint: "https://api.example.com/v1/chat/completions",
    placeholderApiModel: "gpt-4.1-mini 或兼容模型",
    placeholderApiKey: "保存在 chrome.storage.local 中",
    cardTitle: "上下文卡片",
    cardSource: "来源：{title} ({url})",
    cardGenerated: "生成时间：{generatedAt}",
    cardGoal: "目标",
    cardKeyFacts: "关键信息",
    cardDecisions: "已做决策",
    cardOpenQuestions: "待确认问题",
    cardConstraints: "约束条件",
    cardGlossaryEntities: "术语 / 实体",
    cardPinnedMessages: "已置顶消息",
    cardRecentTurnsVerbatim: "最近轮次（原文）",
    cardWarnings: "警告",
    cardUntitled: "未命名页面",
    cardUnknown: "未知",
    cardNotExplicitlyStated: "未明确说明。",
    cardNone: "无",
    needsConfirmation: "需确认",
    inferGoalFallback: "请基于下方压缩后的上下文继续任务。",
    apiSummaryFailedFallback: "API 摘要失败，已回退到本地模式：{message}",
    roleUser: "用户",
    roleAssistant: "助手",
    roleSelection: "选中内容",
    roleSystem: "系统"
  }
};

export function detectPreferredLanguage() {
  const chromeLanguage = typeof chrome !== "undefined" && chrome.i18n?.getUILanguage
    ? chrome.i18n.getUILanguage()
    : "";
  const navigatorLanguage = typeof navigator !== "undefined" ? navigator.language : "";
  return normalizeLanguage(chromeLanguage || navigatorLanguage || DEFAULT_LANGUAGE);
}

export function normalizeLanguage(language) {
  const normalized = String(language || "").trim().toLowerCase();
  if (!normalized) {
    return DEFAULT_LANGUAGE;
  }

  return LANGUAGE_ALIASES[normalized] || (normalized.startsWith("zh") ? "zh-CN" : DEFAULT_LANGUAGE);
}

export function translate(language, key, replacements = {}) {
  const locale = normalizeLanguage(language);
  const dictionary = TRANSLATIONS[locale] || TRANSLATIONS[DEFAULT_LANGUAGE];
  const template = dictionary[key] || TRANSLATIONS[DEFAULT_LANGUAGE][key] || key;

  return template.replace(/\{(\w+)\}/g, (_match, token) => {
    const value = replacements[token];
    return value === undefined || value === null ? `{${token}}` : String(value);
  });
}

export function applyTranslations(root, language) {
  if (!root?.querySelectorAll) {
    return normalizeLanguage(language);
  }

  const locale = normalizeLanguage(language);
  const documentRef = root.nodeType === Node.DOCUMENT_NODE ? root : root.ownerDocument;

  if (documentRef?.documentElement) {
    documentRef.documentElement.lang = locale;
  }

  root.querySelectorAll("[data-i18n]").forEach((node) => {
    node.textContent = translate(locale, node.dataset.i18n);
  });

  root.querySelectorAll("[data-i18n-placeholder]").forEach((node) => {
    node.placeholder = translate(locale, node.dataset.i18nPlaceholder);
  });

  root.querySelectorAll("[data-i18n-title]").forEach((node) => {
    node.title = translate(locale, node.dataset.i18nTitle);
  });

  root.querySelectorAll("[data-i18n-aria-label]").forEach((node) => {
    node.setAttribute("aria-label", translate(locale, node.dataset.i18nAriaLabel));
  });

  return locale;
}

export function localizeMessageRole(language, role) {
  const normalizedRole = String(role || "").trim().toLowerCase();
  const key = {
    user: "roleUser",
    assistant: "roleAssistant",
    selection: "roleSelection",
    system: "roleSystem"
  }[normalizedRole];

  return key ? translate(language, key) : normalizedRole || translate(language, "cardUnknown");
}
