import {
  localizeMessageRole,
  normalizeLanguage,
  translate
} from "./i18n.js";

export function createEmptySummaryState() {
  return {
    processedMessageIds: [],
    rollup: {
      goal: "",
      keyFacts: [],
      decisions: [],
      openQuestions: [],
      constraints: [],
      glossary: []
    }
  };
}

export function mergePinnedItems(messages, pinnedMessageIds) {
  const validIds = new Set(messages.map((message) => message.id));
  return [...new Set(pinnedMessageIds)].filter((id) => validIds.has(id));
}

export function buildRollingSummary({
  previousState,
  messages,
  pinnedMessageIds,
  recentTurnsCount,
  tokenBudget
}) {
  const state = previousState || createEmptySummaryState();
  const processedIds = new Set(state.processedMessageIds || []);
  const recent = messages.slice(-Math.max(0, recentTurnsCount));
  const recentIds = new Set(recent.map((message) => message.id));
  const pinnedIds = new Set(pinnedMessageIds || []);
  const summarizable = messages.filter((message) => !recentIds.has(message.id) && !pinnedIds.has(message.id));
  const newMessages = summarizable.filter((message) => !processedIds.has(message.id));
  const nextRollup = cloneRollup(state.rollup);

  for (const message of newMessages) {
    ingestMessage(nextRollup, message);
    processedIds.add(message.id);
  }

  trimRollup(nextRollup, tokenBudget);

  return {
    processedMessageIds: [...processedIds],
    rollup: nextRollup
  };
}

export async function buildContextCard({ session, settings, mode }) {
  const messages = session.messages || [];
  const recentTurnsCount = settings.recentTurnsCount || 4;
  const recentMessages = messages.slice(-recentTurnsCount);
  const pinnedMessages = messages.filter((message) => session.pinnedMessageIds.includes(message.id));
  const localRollup = session.summaryState?.rollup || createEmptySummaryState().rollup;
  const language = normalizeLanguage(settings.language);

  let cardData = {
    goal: inferGoal(messages, localRollup, language),
    keyFacts: localRollup.keyFacts,
    decisions: localRollup.decisions,
    openQuestions: localRollup.openQuestions,
    constraints: localRollup.constraints,
    glossary: localRollup.glossary
  };

  if (mode === "api" && settings.apiKey && settings.apiEndpoint && settings.apiModel) {
    try {
      cardData = await fetchAbstractiveSummary({
        messages,
        localRollup,
        settings
      });
    } catch (error) {
      cardData.warnings = [translate(language, "apiSummaryFailedFallback", { message: error.message })];
    }
  }

  return formatContextCard({
    language,
    pageTitle: session.title,
    pageUrl: session.pageUrl,
    generatedAt: new Date().toISOString(),
    goal: cardData.goal,
    keyFacts: dedupeItems(cardData.keyFacts),
    decisions: dedupeItems(cardData.decisions),
    openQuestions: dedupeItems(cardData.openQuestions),
    constraints: dedupeItems(cardData.constraints),
    glossary: dedupeItems(cardData.glossary),
    pinnedMessages,
    recentMessages,
    warnings: cardData.warnings || []
  });
}

function cloneRollup(rollup) {
  return {
    goal: rollup?.goal || "",
    keyFacts: [...(rollup?.keyFacts || [])],
    decisions: [...(rollup?.decisions || [])],
    openQuestions: [...(rollup?.openQuestions || [])],
    constraints: [...(rollup?.constraints || [])],
    glossary: [...(rollup?.glossary || [])]
  };
}

function ingestMessage(rollup, message) {
  const lines = splitIntoClaims(message.text);

  if (!rollup.goal && message.role === "user") {
    rollup.goal = truncateSentence(lines[0] || message.text, 180);
  }

  for (const line of lines) {
    const normalized = line.toLowerCase();

    if (looksLikeDecision(normalized)) {
      pushBounded(rollup.decisions, preserveExactText(line), 8);
      continue;
    }

    if (looksLikeConstraint(normalized)) {
      pushBounded(rollup.constraints, preserveExactText(line), 8);
      continue;
    }

    if (looksLikeQuestion(normalized)) {
      pushBounded(rollup.openQuestions, markUncertainty(line), 8);
      continue;
    }

    if (looksLikeGlossary(line)) {
      pushBounded(rollup.glossary, preserveExactText(line), 10);
      continue;
    }

    if (looksInformative(line)) {
      pushBounded(rollup.keyFacts, preserveExactText(line), 12);
    }
  }
}

function splitIntoClaims(text) {
  return String(text || "")
    .split(/\n|(?<=[.!?])\s+/)
    .map((part) => part.trim())
    .filter(Boolean)
    .slice(0, 12);
}

function looksLikeDecision(text) {
  return /\b(decide|decided|use|used|choose|chosen|ship|keep|switch|final)\b/.test(text);
}

function looksLikeConstraint(text) {
  return /\b(must|should not|cannot|can't|constraint|budget|limit|only|required)\b/.test(text);
}

function looksLikeQuestion(text) {
  return text.includes("?") || /\b(open question|unclear|unknown|need to confirm|todo)\b/.test(text);
}

function looksLikeGlossary(text) {
  return /:\s/.test(text) && text.length < 120;
}

function looksInformative(text) {
  return text.length > 20 && !/^(hi|thanks|ok|okay|sure)$/i.test(text);
}

function truncateSentence(text, maxLength) {
  return text.length > maxLength ? `${text.slice(0, maxLength - 3)}...` : text;
}

function preserveExactText(text) {
  return text.replace(/\s+/g, " ").trim();
}

function markUncertainty(text) {
  if (/\b(maybe|possibly|unclear|unknown)\b/i.test(text)) {
    return preserveExactText(text);
  }
  return `${preserveExactText(text)} [Needs confirmation]`;
}

function pushBounded(list, item, limit) {
  if (!item || list.includes(item)) {
    return;
  }

  list.push(item);
  if (list.length > limit) {
    list.shift();
  }
}

function trimRollup(rollup, tokenBudget) {
  const approximateMaxChars = Math.max(1200, tokenBudget * 4);
  const buckets = ["keyFacts", "decisions", "openQuestions", "constraints", "glossary"];

  while (estimateRollupChars(rollup) > approximateMaxChars) {
    const bucket = buckets.sort((a, b) => rollup[b].length - rollup[a].length)[0];
    if (!rollup[bucket].length) {
      break;
    }
    rollup[bucket].shift();
  }
}

function estimateRollupChars(rollup) {
  return [
    rollup.goal,
    ...rollup.keyFacts,
    ...rollup.decisions,
    ...rollup.openQuestions,
    ...rollup.constraints,
    ...rollup.glossary
  ].join("\n").length;
}

function inferGoal(messages, rollup, language) {
  if (rollup.goal) {
    return rollup.goal;
  }

  const firstUser = messages.find((message) => message.role === "user");
  return firstUser ? truncateSentence(firstUser.text, 180) : translate(language, "inferGoalFallback");
}

function dedupeItems(items) {
  return [...new Set((items || []).map((item) => preserveExactText(item)).filter(Boolean))];
}

function formatContextCard({
  language,
  pageTitle,
  pageUrl,
  generatedAt,
  goal,
  keyFacts,
  decisions,
  openQuestions,
  constraints,
  glossary,
  pinnedMessages,
  recentMessages,
  warnings
}) {
  const sections = [
    `# ${translate(language, "cardTitle")}`,
    translate(language, "cardSource", {
      title: pageTitle || translate(language, "cardUntitled"),
      url: pageUrl || translate(language, "cardUnknown")
    }),
    translate(language, "cardGenerated", { generatedAt }),
    "",
    `## ${translate(language, "cardGoal")}`,
    goal || translate(language, "cardNotExplicitlyStated"),
    "",
    `## ${translate(language, "cardKeyFacts")}`,
    renderList(language, keyFacts),
    "",
    `## ${translate(language, "cardDecisions")}`,
    renderList(language, decisions),
    "",
    `## ${translate(language, "cardOpenQuestions")}`,
    renderList(language, openQuestions),
    "",
    `## ${translate(language, "cardConstraints")}`,
    renderList(language, constraints),
    "",
    `## ${translate(language, "cardGlossaryEntities")}`,
    renderList(language, glossary),
    "",
    `## ${translate(language, "cardPinnedMessages")}`,
    renderMessages(language, pinnedMessages),
    "",
    `## ${translate(language, "cardRecentTurnsVerbatim")}`,
    renderMessages(language, recentMessages)
  ];

  if (warnings?.length) {
    sections.push("", `## ${translate(language, "cardWarnings")}`, renderList(language, warnings));
  }

  return sections.join("\n");
}

function renderList(language, items) {
  if (!items || !items.length) {
    return `- ${translate(language, "cardNone")}`;
  }

  return items.map((item) => `- ${localizeListItem(language, item)}`).join("\n");
}

function renderMessages(language, messages) {
  if (!messages || !messages.length) {
    return `- ${translate(language, "cardNone")}`;
  }

  return messages
    .map((message) => `- [${localizeMessageRole(language, message.role)}] ${truncateSentence(message.text, 500)}`)
    .join("\n");
}

function localizeListItem(language, item) {
  return String(item || "").replace("[Needs confirmation]", `[${translate(language, "needsConfirmation")}]`);
}

async function fetchAbstractiveSummary({ messages, localRollup, settings }) {
  const prompt = [
    "You are a careful conversation compressor.",
    "Rules:",
    "- Do not fabricate.",
    "- If something is uncertain, say 'Uncertain'.",
    "- Keep names, numbers, and constraints exact.",
    "- Output JSON with keys: goal, keyFacts, decisions, openQuestions, constraints, glossary.",
    "",
    "Local rollup:",
    JSON.stringify(localRollup, null, 2),
    "",
    "Recent messages:",
    JSON.stringify(messages.slice(-12), null, 2)
  ].join("\n");

  const response = await fetch(settings.apiEndpoint, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "Authorization": `Bearer ${settings.apiKey}`
    },
    body: JSON.stringify({
      model: settings.apiModel,
      messages: [
        {
          role: "system",
          content: "You summarize conversations into compact structured context."
        },
        {
          role: "user",
          content: prompt
        }
      ],
      temperature: 0.1
    })
  });

  if (!response.ok) {
    throw new Error(`HTTP ${response.status}`);
  }

  const data = await response.json();
  const content = data.choices?.[0]?.message?.content || data.output_text || "";
  return JSON.parse(extractJson(content));
}

function extractJson(text) {
  const match = text.match(/\{[\s\S]*\}/);
  if (!match) {
    throw new Error("No JSON object found in API response.");
  }

  return match[0];
}
