(function () {
  const SITE_PROFILES = [
    {
      id: "chatgpt",
      hostPatterns: ["chat.openai.com", "chatgpt.com"],
      messageSelectors: [
        "[data-message-author-role]",
        "[data-testid^='conversation-turn-']"
      ]
    },
    {
      id: "claude",
      hostPatterns: ["claude.ai"],
      messageSelectors: [
        "[data-testid='user-message']",
        "[data-testid='assistant-message']",
        ".font-user-message",
        ".font-claude-message"
      ]
    },
    {
      id: "gemini",
      hostPatterns: ["gemini.google.com"],
      messageSelectors: [
        "[data-test-id='conversation-turn']",
        "message-content",
        ".conversation-container .message"
      ]
    }
  ];

  let observer = null;
  let debounceTimer = null;

  init();

  function init() {
    chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
      if (message.type === "CAPTURE_PAGE_NOW") {
        captureConversation()
          .then((payload) => sendResponse({ ok: true, payload }))
          .catch((error) => sendResponse({ ok: false, error: error.message }));
        return true;
      }

      if (message.type === "GET_SELECTION_SUMMARY_INPUT") {
        sendResponse({
          ok: true,
          payload: {
            pageUrl: location.href,
            title: document.title,
            selectionText: getSelectionText()
          }
        });
      }

      return false;
    });

    startObserver();
    scheduleCapture();
  }

  function startObserver() {
    if (observer) {
      observer.disconnect();
    }

    observer = new MutationObserver(() => {
      scheduleCapture();
    });

    observer.observe(document.body, {
      childList: true,
      subtree: true,
      characterData: true
    });
  }

  function scheduleCapture() {
    window.clearTimeout(debounceTimer);
    debounceTimer = window.setTimeout(() => {
      captureConversation().catch(() => {});
    }, 1000);
  }

  async function captureConversation() {
    const messages = extractMessages();
    const payload = {
      pageUrl: location.href,
      title: document.title,
      messages
    };

    await chrome.runtime.sendMessage({
      type: "UPSERT_CAPTURED_MESSAGES",
      payload
    });

    return payload;
  }

  function extractMessages() {
    const profile = resolveProfile();
    const candidates = collectCandidateNodes(profile);
    const seenText = new Set();

    return candidates
      .map((node, index) => normalizeNodeToMessage(node, index))
      .filter((message) => {
        if (!message.text || message.text.length < 2) {
          return false;
        }

        const dedupeKey = `${message.role}:${message.text}`;
        if (seenText.has(dedupeKey)) {
          return false;
        }

        seenText.add(dedupeKey);
        return true;
      });
  }

  function resolveProfile() {
    const host = location.hostname;
    return SITE_PROFILES.find((profile) =>
      profile.hostPatterns.some((pattern) => host.includes(pattern))
    );
  }

  function collectCandidateNodes(profile) {
    if (profile) {
      const nodes = [];
      for (const selector of profile.messageSelectors) {
        const found = [...document.querySelectorAll(selector)];
        if (found.length) {
          nodes.push(...found);
        }
      }
      if (nodes.length) {
        return uniqueNodes(nodes);
      }
    }

    const selectionText = getSelectionText();
    if (selectionText) {
      return [
        {
          dataset: { role: "selection" },
          innerText: selectionText,
          textContent: selectionText
        }
      ];
    }

    return [...document.querySelectorAll("article, main p, [role='article'], .message, .chat-message")].slice(0, 100);
  }

  function normalizeNodeToMessage(node, index) {
    const role = inferRole(node, index);
    const text = cleanupText(node.innerText || node.textContent || "");
    const id = node.dataset?.messageId
      || node.id
      || `${role}-${index}-${hashText(text)}`;

    return {
      id,
      role,
      text,
      order: index,
      source: location.hostname,
      capturedAt: new Date().toISOString()
    };
  }

  function inferRole(node, index) {
    const explicitRole = node.dataset?.messageAuthorRole || node.dataset?.role;
    if (explicitRole) {
      return explicitRole.toLowerCase();
    }

    const text = `${node.className || ""} ${node.getAttribute?.("data-testid") || ""}`.toLowerCase();
    if (text.includes("assistant") || text.includes("model") || text.includes("claude")) {
      return "assistant";
    }
    if (text.includes("user") || text.includes("human")) {
      return "user";
    }
    return index % 2 === 0 ? "user" : "assistant";
  }

  function cleanupText(text) {
    return String(text || "")
      .replace(/\u00a0/g, " ")
      .replace(/\n{3,}/g, "\n\n")
      .replace(/[ \t]{2,}/g, " ")
      .trim();
  }

  function getSelectionText() {
    const selection = window.getSelection();
    return selection ? cleanupText(selection.toString()) : "";
  }

  function uniqueNodes(nodes) {
    return [...new Set(nodes)];
  }

  function hashText(text) {
    let hash = 0;
    for (let i = 0; i < text.length; i += 1) {
      hash = (hash << 5) - hash + text.charCodeAt(i);
      hash |= 0;
    }
    return Math.abs(hash);
  }
})();
