const DEFAULT_WEBHOOK_URL = "https://n8n.incluc0de.com.br/webhook/gptibia-chat";
const HEALTH_URL = "https://laqjrfeigqoxpycuyhvn.supabase.co/functions/v1/tibiawiki-api/health";

const STORAGE_KEYS = {
  sessionId: "gptibia_session_id",
  webhookUrl: "gptibia_webhook_url",
};

const els = {
  sidebar: document.getElementById("sidebar"),
  menuToggle: document.getElementById("menuToggle"),
  messages: document.getElementById("messages"),
  chatForm: document.getElementById("chatForm"),
  messageInput: document.getElementById("messageInput"),
  sendBtn: document.getElementById("sendBtn"),
  sessionIdInput: document.getElementById("sessionIdInput"),
  newSessionBtn: document.getElementById("newSessionBtn"),
  webhookUrlInput: document.getElementById("webhookUrlInput"),
  resetUrlBtn: document.getElementById("resetUrlBtn"),
  clearChatBtn: document.getElementById("clearChatBtn"),
  healthMeta: document.getElementById("healthMeta"),
  quickPrompts: document.getElementById("quickPrompts"),
  openInspectorBtn: document.getElementById("openInspectorBtn"),
  closeInspectorBtn: document.getElementById("closeInspectorBtn"),
  inspectorModal: document.getElementById("inspectorModal"),
  requestExample: document.getElementById("requestExample"),
  lastResponseJson: document.getElementById("lastResponseJson"),
};

function generateSessionId() {
  const rand = Math.random().toString(36).slice(2, 8);
  return `web-${Date.now().toString(36)}-${rand}`;
}

function getSessionId() {
  let id = localStorage.getItem(STORAGE_KEYS.sessionId);
  if (!id) {
    id = generateSessionId();
    localStorage.setItem(STORAGE_KEYS.sessionId, id);
  }
  return id;
}

function getWebhookUrl() {
  return localStorage.getItem(STORAGE_KEYS.webhookUrl) || DEFAULT_WEBHOOK_URL;
}

function escapeHtml(text) {
  return String(text)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function renderInline(text) {
  let html = escapeHtml(text);
  html = html.replace(/`([^`]+)`/g, "<code>$1</code>");
  html = html.replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");
  html = html.replace(/\*([^*]+)\*/g, "<em>$1</em>");
  return html;
}

function renderMarkdown(markdown) {
  const lines = String(markdown || "").replace(/\r\n/g, "\n").split("\n");
  const out = [];
  let i = 0;

  while (i < lines.length) {
    const line = lines[i];

    // Fenced code block
    if (line.trim().startsWith("```")) {
      const codeLines = [];
      i++;
      while (i < lines.length && !lines[i].trim().startsWith("```")) {
        codeLines.push(escapeHtml(lines[i]));
        i++;
      }
      if (i < lines.length) i++;
      out.push(`<pre class="code-block"><code>${codeLines.join("\n")}</code></pre>`);
      continue;
    }

    // Table block
    if (line.trim().startsWith("|") && i + 1 < lines.length && /^\s*\|[\s\-:|]+\|\s*$/.test(lines[i + 1])) {
      const headers = line
        .trim()
        .slice(1, -1)
        .split("|")
        .map((c) => renderInline(c.trim()));
      i += 2;
      const rows = [];
      while (i < lines.length && lines[i].trim().startsWith("|")) {
        const cols = lines[i]
          .trim()
          .slice(1, -1)
          .split("|")
          .map((c) => renderInline(c.trim()));
        rows.push(cols);
        i++;
      }
      out.push("<table><thead><tr>" + headers.map((h) => `<th>${h}</th>`).join("") + "</tr></thead><tbody>");
      for (const r of rows) {
        out.push("<tr>" + r.map((c) => `<td>${c}</td>`).join("") + "</tr>");
      }
      out.push("</tbody></table>");
      continue;
    }

    // Headings
    const headingMatch = line.match(/^(#{1,3})\s+(.*)$/);
    if (headingMatch) {
      const level = headingMatch[1].length;
      out.push(`<h${level}>${renderInline(headingMatch[2])}</h${level}>`);
      i++;
      continue;
    }

    // Unordered list
    if (/^\s*[-*]\s+/.test(line)) {
      const items = [];
      while (i < lines.length && /^\s*[-*]\s+/.test(lines[i])) {
        items.push(`<li>${renderInline(lines[i].replace(/^\s*[-*]\s+/, ""))}</li>`);
        i++;
      }
      out.push(`<ul>${items.join("")}</ul>`);
      continue;
    }

    // Ordered list
    if (/^\s*\d+\.\s+/.test(line)) {
      const items = [];
      while (i < lines.length && /^\s*\d+\.\s+/.test(lines[i])) {
        items.push(`<li>${renderInline(lines[i].replace(/^\s*\d+\.\s+/, ""))}</li>`);
        i++;
      }
      out.push(`<ol>${items.join("")}</ol>`);
      continue;
    }

    if (!line.trim()) {
      i++;
      continue;
    }

    const paraLines = [];
    while (
      i < lines.length &&
      lines[i].trim() &&
      !lines[i].trim().startsWith("```") &&
      !lines[i].trim().startsWith("|") &&
      !/^(#{1,3})\s+/.test(lines[i]) &&
      !/^\s*[-*]\s+/.test(lines[i]) &&
      !/^\s*\d+\.\s+/.test(lines[i])
    ) {
      paraLines.push(renderInline(lines[i]));
      i++;
    }
    out.push(`<p>${paraLines.join("<br />")}</p>`);
  }

  return out.join("\n");
}

function appendMessage(role, content, metaText = "") {
  const card = document.createElement("article");
  card.className = `msg ${
    role === "user" ? "msg-user" : role === "error" ? "msg-error" : "msg-assistant"
  }`;

  const header = document.createElement("div");
  header.className = "msg-meta";
  const label = role === "user" ? "Jogador" : role === "error" ? "Erro" : "GPTibia";
  header.innerHTML = `<span class="msg-role">${label}</span><span>${escapeHtml(metaText)}</span>`;

  const body = document.createElement("div");
  body.className = "markdown-body";
  if (role === "user") {
    body.textContent = content;
  } else {
    body.innerHTML = renderMarkdown(content);
  }

  card.appendChild(header);
  card.appendChild(body);
  els.messages.appendChild(card);
  els.messages.scrollTop = els.messages.scrollHeight;
  return card;
}

function showWelcome() {
  els.messages.innerHTML = "";
  appendMessage(
    "assistant",
    [
      "Saudações, aventureiro! Eu sou o **GPTibia**, seu oráculo tático conectado via **Webhook do n8n**.",
      "",
      "Para responder com precisão factual, combino três fontes em tempo real:",
      "- **RAG no Supabase (pgvector):** 2.611 documentos (2.626 chunks) com contexto de quests, criaturas, spells e imbuements.",
      "- **TibiaWiki Structured API:** dados exatos de quests (`dangers` e recompensas), bestiário, atributos de itens (`item_details`) e preços de NPCs.",
      "- **TibiaData API v4:** status ao vivo de personagens, mortes recentes e servidores.",
      "",
      "Escolha um caso de uso na barra lateral ou digite sua dúvida abaixo.",
    ].join("\n"),
    "Pronto para consultar"
  );
}

function refreshRequestExample() {
  const url = els.webhookUrlInput.value.trim() || DEFAULT_WEBHOOK_URL;
  const sessionId = els.sessionIdInput.value.trim();
  const sample = {
    method: "POST",
    url,
    headers: { "Content-Type": "application/json" },
    body: {
      message: "Os demons da Annihilator são diferentes e quais são as recompensas da quest?",
      sessionId,
    },
  };
  els.requestExample.textContent = JSON.stringify(sample, null, 2);
}

async function loadHealth() {
  try {
    const res = await fetch(HEALTH_URL);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    const c = data.counts || {};
    els.healthMeta.textContent = `Online • ${c.rag_documents || 0} docs RAG • ${c.creatures || 0} criaturas • ${c.items || 0} itens • ${c.quests || 0} quests`;
  } catch {
    els.healthMeta.textContent = "Conectado ao Webhook do n8n";
  }
}

async function sendMessage(text) {
  const clean = text.trim();
  if (!clean) return;

  const webhookUrl = els.webhookUrlInput.value.trim() || DEFAULT_WEBHOOK_URL;
  localStorage.setItem(STORAGE_KEYS.webhookUrl, webhookUrl);
  const sessionId = els.sessionIdInput.value.trim();

  appendMessage("user", clean, new Date().toLocaleTimeString("pt-BR"));
  els.messageInput.value = "";
  els.sendBtn.disabled = true;

  const start = performance.now();
  const loadingCard = appendMessage(
    "assistant",
    "_Consultando Supabase RAG, TibiaWiki API e TibiaData..._",
    `Sessão: ${sessionId}`
  );

  try {
    const response = await fetch(webhookUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ message: clean, sessionId }),
    });

    const rawText = await response.text();
    let parsed;
    try {
      parsed = JSON.parse(rawText);
    } catch {
      parsed = { reply: rawText };
    }

    els.lastResponseJson.textContent = JSON.stringify(parsed, null, 2);
    loadingCard.remove();

    if (!response.ok || parsed.ok === false) {
      throw new Error(parsed.error || `Erro HTTP ${response.status}`);
    }

    const elapsed = ((performance.now() - start) / 1000).toFixed(1);
    const reply = parsed.reply || parsed.output || JSON.stringify(parsed);
    appendMessage("assistant", reply, `Respondido em ${elapsed}s • ${sessionId}`);
  } catch (err) {
    loadingCard.remove();
    appendMessage("error", `Não foi possível obter resposta do Webhook: **${err.message}**`, "Falha HTTP");
  } finally {
    els.sendBtn.disabled = false;
    els.messageInput.focus();
  }
}

function init() {
  els.sessionIdInput.value = getSessionId();
  els.webhookUrlInput.value = getWebhookUrl();
  refreshRequestExample();
  showWelcome();
  loadHealth();

  els.chatForm.addEventListener("submit", (e) => {
    e.preventDefault();
    sendMessage(els.messageInput.value);
  });

  els.messageInput.addEventListener("keydown", (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      sendMessage(els.messageInput.value);
    }
  });

  els.quickPrompts.addEventListener("click", (e) => {
    const btn = e.target.closest(".prompt-btn");
    if (!btn) return;
    const prompt = btn.getAttribute("data-prompt");
    if (prompt) {
      els.sidebar.classList.remove("open");
      sendMessage(prompt);
    }
  });

  els.newSessionBtn.addEventListener("click", () => {
    const fresh = generateSessionId();
    localStorage.setItem(STORAGE_KEYS.sessionId, fresh);
    els.sessionIdInput.value = fresh;
    refreshRequestExample();
    showWelcome();
  });

  els.resetUrlBtn.addEventListener("click", () => {
    localStorage.removeItem(STORAGE_KEYS.webhookUrl);
    els.webhookUrlInput.value = DEFAULT_WEBHOOK_URL;
    refreshRequestExample();
  });

  els.webhookUrlInput.addEventListener("change", () => {
    localStorage.setItem(STORAGE_KEYS.webhookUrl, els.webhookUrlInput.value.trim() || DEFAULT_WEBHOOK_URL);
    refreshRequestExample();
  });

  els.clearChatBtn.addEventListener("click", showWelcome);

  els.menuToggle.addEventListener("click", () => {
    els.sidebar.classList.toggle("open");
  });

  els.openInspectorBtn.addEventListener("click", () => {
    refreshRequestExample();
    els.inspectorModal.classList.remove("hidden");
  });

  els.closeInspectorBtn.addEventListener("click", () => {
    els.inspectorModal.classList.add("hidden");
  });

  els.inspectorModal.addEventListener("click", (e) => {
    if (e.target === els.inspectorModal) {
      els.inspectorModal.classList.add("hidden");
    }
  });
}

init();
