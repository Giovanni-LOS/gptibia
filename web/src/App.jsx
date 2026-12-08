import { useEffect, useRef, useState } from "react";
import { ArrowUp, FileCode2, Menu, Trash2 } from "lucide-react";
import { DEFAULT_WEBHOOK_URL, HEALTH_URL, USE_CASE_PRESETS } from "./data/presets";
import { Sidebar } from "./components/Sidebar";
import { CodexEmptyState } from "./components/CodexEmptyState";
import { ChatThread } from "./components/ChatThread";
import { InspectorModal } from "./components/InspectorModal";

const STORAGE_KEYS = {
  sessionId: "gptibia_session_id",
  webhookUrl: "gptibia_webhook_url",
};

function createSessionId() {
  const rand = Math.random().toString(36).slice(2, 8);
  return `web-${Date.now().toString(36)}-${rand}`;
}

export function App() {
  const [sessionId, setSessionId] = useState(() => {
    const saved = localStorage.getItem(STORAGE_KEYS.sessionId);
    if (saved) return saved;
    const fresh = createSessionId();
    localStorage.setItem(STORAGE_KEYS.sessionId, fresh);
    return fresh;
  });

  const [webhookUrl, setWebhookUrl] = useState(
    () => localStorage.getItem(STORAGE_KEYS.webhookUrl) || DEFAULT_WEBHOOK_URL
  );
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [health, setHealth] = useState(null);
  const [activePresetId, setActivePresetId] = useState(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [inspectorOpen, setInspectorOpen] = useState(false);
  const [lastResponse, setLastResponse] = useState(null);

  const searchInputRef = useRef(null);
  const composerRef = useRef(null);
  const scrollAnchorRef = useRef(null);

  useEffect(() => {
    let cancelled = false;
    fetch(HEALTH_URL)
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!cancelled && data) setHealth(data);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    scrollAnchorRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages, loading]);

  useEffect(() => {
    function handleShortcut(e) {
      if (e.key === "/" && document.activeElement?.tagName !== "TEXTAREA" && document.activeElement?.tagName !== "INPUT") {
        e.preventDefault();
        searchInputRef.current?.focus();
      }
    }
    window.addEventListener("keydown", handleShortcut);
    return () => window.removeEventListener("keydown", handleShortcut);
  }, []);

  function updateWebhookUrl(next) {
    setWebhookUrl(next);
    localStorage.setItem(STORAGE_KEYS.webhookUrl, next || DEFAULT_WEBHOOK_URL);
  }

  function resetWebhookUrl() {
    localStorage.removeItem(STORAGE_KEYS.webhookUrl);
    setWebhookUrl(DEFAULT_WEBHOOK_URL);
  }

  function handleNewSession() {
    const fresh = createSessionId();
    localStorage.setItem(STORAGE_KEYS.sessionId, fresh);
    setSessionId(fresh);
    setMessages([]);
    setActivePresetId(null);
    setLastResponse(null);
  }

  async function sendMessage(rawText, preset = null) {
    const text = rawText.trim();
    if (!text || loading) return;

    const targetUrl = webhookUrl.trim() || DEFAULT_WEBHOOK_URL;
    if (preset) setActivePresetId(preset.id);

    const userMsg = {
      id: `u-${Date.now()}`,
      role: "user",
      content: text,
      meta: new Date().toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" }),
    };

    setMessages((prev) => [...prev, userMsg]);
    setInput("");
    setLoading(true);
    const start = performance.now();

    try {
      const response = await fetch(targetUrl, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: text, sessionId }),
      });

      const bodyText = await response.text();
      let parsed;
      try {
        parsed = JSON.parse(bodyText);
      } catch {
        parsed = { reply: bodyText };
      }

      setLastResponse(parsed);

      if (!response.ok || parsed.ok === false) {
        throw new Error(parsed.error || `HTTP ${response.status}`);
      }

      const elapsed = ((performance.now() - start) / 1000).toFixed(1);
      const replyText = parsed.reply || parsed.output || JSON.stringify(parsed);

      const followUp =
        preset?.id === "CT06"
          ? {
              label: "Continuar contexto (CT06): perguntar os 3 melhores imbuements para ela",
              prompt: "E quais os 3 melhores imbuements para colocar nela pro meu level?",
            }
          : null;

      setMessages((prev) => [
        ...prev,
        {
          id: `a-${Date.now()}`,
          role: "assistant",
          content: replyText,
          meta: `${elapsed}s · ${sessionId}`,
          followUp,
        },
      ]);
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        {
          id: `e-${Date.now()}`,
          role: "error",
          content: `Falha ao consultar o Webhook: ${err.message}`,
          meta: "Erro de comunicação",
        },
      ]);
    } finally {
      setLoading(false);
      composerRef.current?.focus();
    }
  }

  function handleSelectPreset(preset) {
    setSidebarOpen(false);
    sendMessage(preset.prompt, preset);
  }

  function handleSubmit(e) {
    e.preventDefault();
    setActivePresetId(null);
    sendMessage(input);
  }

  const counts = health?.counts;
  const statusLine = counts
    ? `${counts.rag_documents.toLocaleString("pt-BR")} docs RAG · ${counts.creatures.toLocaleString("pt-BR")} criaturas · ${counts.items.toLocaleString("pt-BR")} itens`
    : "Conectado ao Webhook n8n";

  return (
    <div className="app-shell">
      <Sidebar
        open={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
        presets={USE_CASE_PRESETS}
        searchTerm={searchTerm}
        onSearchChange={setSearchTerm}
        searchInputRef={searchInputRef}
        activePresetId={activePresetId}
        onSelectPreset={handleSelectPreset}
        sessionId={sessionId}
        onNewSession={handleNewSession}
        webhookUrl={webhookUrl}
        onWebhookUrlChange={updateWebhookUrl}
        onResetWebhookUrl={resetWebhookUrl}
        onOpenInspector={() => setInspectorOpen(true)}
      />

      {sidebarOpen && (
        <div
          className="sidebar-scrim"
          onClick={() => setSidebarOpen(false)}
          aria-hidden="true"
        />
      )}

      <main className="workspace">
        <header className="topbar">
          <div className="topbar-left">
            <button
              type="button"
              className="icon-btn mobile-only"
              onClick={() => setSidebarOpen(true)}
              aria-label="Abrir navegação"
            >
              <Menu size={16} strokeWidth={1.5} />
            </button>
            <div className="topbar-context">
              <span className="topbar-title">Oráculo Tático</span>
              <span className="topbar-telemetry">
                <span className="live-dot" aria-hidden="true" />
                <span>{statusLine}</span>
              </span>
            </div>
          </div>

          <div className="topbar-actions">
            <button
              type="button"
              className="secondary-btn compact"
              onClick={() => setInspectorOpen(true)}
            >
              <FileCode2 size={16} strokeWidth={1.5} />
              <span className="hide-xs">Contrato HTTP</span>
            </button>
            {messages.length > 0 && (
              <button
                type="button"
                className="secondary-btn compact"
                onClick={() => {
                  setMessages([]);
                  setActivePresetId(null);
                }}
              >
                <Trash2 size={16} strokeWidth={1.5} />
                <span className="hide-xs">Limpar</span>
              </button>
            )}
          </div>
        </header>

        <div className="stage-scroll">
          <div className="stage-container">
            {messages.length === 0 ? (
              <CodexEmptyState
                health={health}
                onPrimaryAction={() => handleSelectPreset(USE_CASE_PRESETS[0])}
                onInspect={() => setInspectorOpen(true)}
              />
            ) : (
              <ChatThread
                messages={messages}
                loading={loading}
                onFollowUp={(prompt) => sendMessage(prompt)}
              />
            )}
            <div ref={scrollAnchorRef} />
          </div>
        </div>

        <footer className="composer-dock">
          <form className="composer-box" onSubmit={handleSubmit}>
            <textarea
              ref={composerRef}
              rows={2}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  setActivePresetId(null);
                  sendMessage(input);
                }
              }}
              placeholder="Consultar quest, criatura, item ou mundo"
              aria-label="Pergunta ao GPTibia"
            />
            <div className="composer-bar">
              <div className="composer-hints">
                <kbd className="keycap">Enter</kbd>
                <span>enviar</span>
                <span className="sep">·</span>
                <kbd className="keycap">Shift + Enter</kbd>
                <span>quebrar linha</span>
              </div>
              <button
                type="submit"
                className="primary-btn compact"
                disabled={loading || !input.trim()}
              >
                <span>{loading ? "Consultando" : "Consultar"}</span>
                <ArrowUp size={16} strokeWidth={1.5} />
              </button>
            </div>
          </form>
        </footer>
      </main>

      <InspectorModal
        open={inspectorOpen}
        onClose={() => setInspectorOpen(false)}
        webhookUrl={webhookUrl.trim() || DEFAULT_WEBHOOK_URL}
        sessionId={sessionId}
        lastResponse={lastResponse}
      />
    </div>
  );
}

export default App;
