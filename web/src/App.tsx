import { useEffect, useRef, useState } from "react";
import type { ChangeEvent, FormEvent, KeyboardEvent } from "react";
import { toast } from "sonner";
import { ArrowUp, Menu, Search, Trash2 } from "lucide-react";
import type {
  CharacterContext,
  ChatMessage,
  CodexCardItem,
  HealthResponse,
  TacticalPreset,
  WebhookResponsePayload,
} from "@/types/chat";
import {
  DEFAULT_WEBHOOK_URL,
  HEALTH_URL,
  ROTATING_PLACEHOLDERS,
  TACTICAL_PRESETS,
  VOCATION_OPTIONS,
} from "@/data/tibiaCodex";
import { Sidebar } from "@/components/Sidebar";
import { CodexStage } from "@/components/CodexStage";
import { ChatThread } from "@/components/ChatThread";
import { InspectorDialog } from "@/components/InspectorDialog";
import { CommandPalette } from "@/components/CommandPalette";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Toaster } from "@/components/ui/sonner";

const STORAGE_KEYS = {
  sessionId: "gptibia_session_id",
  webhookUrl: "gptibia_webhook_url",
};

function createSessionId(): string {
  const rand = Math.random().toString(36).slice(2, 8);
  return `web-${Date.now().toString(36)}-${rand}`;
}

function formatContextTag(character: CharacterContext): string {
  const parts: string[] = [];
  if (character.vocation) {
    const found = VOCATION_OPTIONS.find((item) => item.value === character.vocation);
    parts.push(found?.short ?? character.vocation);
  }
  if (character.level.trim()) {
    parts.push(`Lv ${character.level.trim()}`);
  }
  return parts.join(" · ");
}

export function App() {
  const [sessionId, setSessionId] = useState<string>(() => {
    const saved = localStorage.getItem(STORAGE_KEYS.sessionId);
    if (saved) return saved;
    const fresh = createSessionId();
    localStorage.setItem(STORAGE_KEYS.sessionId, fresh);
    return fresh;
  });

  const [webhookUrl, setWebhookUrl] = useState<string>(
    () => localStorage.getItem(STORAGE_KEYS.webhookUrl) || DEFAULT_WEBHOOK_URL
  );
  const [character, setCharacter] = useState<CharacterContext>({
    vocation: "",
    level: "",
    applyToPrompt: true,
  });
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState<string>("");
  const [loading, setLoading] = useState<boolean>(false);
  const [health, setHealth] = useState<HealthResponse | null>(null);
  const [activePresetId, setActivePresetId] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState<string>("");
  const [placeholderIndex, setPlaceholderIndex] = useState<number>(0);
  const [sidebarOpen, setSidebarOpen] = useState<boolean>(false);
  const [inspectorOpen, setInspectorOpen] = useState<boolean>(false);
  const [commandOpen, setCommandOpen] = useState<boolean>(false);
  const [lastResponse, setLastResponse] = useState<WebhookResponsePayload | null>(null);

  const searchInputRef = useRef<HTMLInputElement | null>(null);
  const composerRef = useRef<HTMLTextAreaElement | null>(null);
  const scrollAnchorRef = useRef<HTMLDivElement | null>(null);
  const abortControllerRef = useRef<AbortController | null>(null);

  useEffect(() => {
    let cancelled = false;
    fetch(HEALTH_URL)
      .then((res) => (res.ok ? (res.json() as Promise<HealthResponse>) : null))
      .then((data) => {
        if (!cancelled && data) setHealth(data);
      })
      .catch(() => {});

    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setPlaceholderIndex((prev) => (prev + 1) % ROTATING_PLACEHOLDERS.length);
    }, 5500);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    scrollAnchorRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages, loading]);

  useEffect(() => {
    function handleShortcut(event: globalThis.KeyboardEvent) {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setCommandOpen((prev) => !prev);
        return;
      }
      const target = document.activeElement?.tagName;
      if (event.key === "/" && target !== "TEXTAREA" && target !== "INPUT") {
        event.preventDefault();
        searchInputRef.current?.focus();
      }
    }
    window.addEventListener("keydown", handleShortcut);
    return () => window.removeEventListener("keydown", handleShortcut);
  }, []);

  function updateWebhookUrl(next: string) {
    setWebhookUrl(next);
    localStorage.setItem(STORAGE_KEYS.webhookUrl, next || DEFAULT_WEBHOOK_URL);
  }

  function resetWebhookUrl() {
    localStorage.removeItem(STORAGE_KEYS.webhookUrl);
    setWebhookUrl(DEFAULT_WEBHOOK_URL);
    toast.success("Endpoint restaurado para o padrão");
  }

  function handleNewSession(notify = true) {
    abortControllerRef.current?.abort();
    abortControllerRef.current = null;
    const fresh = createSessionId();
    localStorage.setItem(STORAGE_KEYS.sessionId, fresh);
    setSessionId(fresh);
    setMessages([]);
    setLoading(false);
    setActivePresetId(null);
    setLastResponse(null);
    if (notify) toast("Nova conversa iniciada");
  }

  function resizeComposer(textarea: HTMLTextAreaElement) {
    textarea.style.height = "auto";
    textarea.style.height = `${Math.min(textarea.scrollHeight, 152)}px`;
  }

  function handleInputChange(event: ChangeEvent<HTMLTextAreaElement>) {
    setInput(event.target.value);
    resizeComposer(event.target);
  }

  async function sendMessage(
    rawText: string,
    options?: { presetId?: string; preserveRawPrompt?: boolean }
  ) {
    const cleanText = rawText.trim();
    if (!cleanText || loading) return;

    const targetUrl = webhookUrl.trim() || DEFAULT_WEBHOOK_URL;
    if (options?.presetId) setActivePresetId(options.presetId);

    const contextSummary = formatContextTag(character);
    const shouldAttachContext =
      Boolean(contextSummary) && character.applyToPrompt && !options?.preserveRawPrompt;

    const outgoingMessage = shouldAttachContext
      ? `[Contexto do jogador: ${character.vocation || "Vocação não informada"}${
          character.level.trim() ? `, Level ${character.level.trim()}` : ""
        }]\n\n${cleanText}`
      : cleanText;

    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      role: "user",
      content: cleanText,
      contextApplied: shouldAttachContext ? contextSummary : undefined,
      meta: new Date().toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" }),
    };

    setMessages((prev) => [...prev, userMsg]);
    setInput("");
    if (composerRef.current) composerRef.current.style.height = "auto";
    setLoading(true);
    const start = performance.now();

    const controller = new AbortController();
    abortControllerRef.current?.abort();
    abortControllerRef.current = controller;
    let timedOut = false;
    const timeoutId = window.setTimeout(() => {
      timedOut = true;
      controller.abort();
    }, 45000);

    try {
      const response = await fetch(targetUrl, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: outgoingMessage, sessionId }),
        signal: controller.signal,
      });

      const bodyText = await response.text();
      let parsed: WebhookResponsePayload;
      try {
        parsed = JSON.parse(bodyText) as WebhookResponsePayload;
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
        options?.presetId === "CT06"
          ? {
              label: "Perguntar quais são os 3 melhores imbuements para essa arma",
              prompt: "E quais os 3 melhores imbuements para colocar nela pro meu level?",
            }
          : null;

      setMessages((prev) => [
        ...prev,
        {
          id: `a-${Date.now()}`,
          role: "assistant",
          content: replyText,
          meta: `${elapsed}s`,
          followUp,
        },
      ]);
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") {
        if (timedOut) {
          toast.error("A consulta demorou mais que o esperado (timeout)");
          setMessages((prev) => [
            ...prev,
            {
              id: `e-${Date.now()}`,
              role: "error",
              content: "Tempo limite excedido (45s) ao aguardar resposta do servidor.",
              meta: "Timeout de requisição",
            },
          ]);
        }
        return;
      }
      const message = error instanceof Error ? error.message : "Erro desconhecido";
      toast.error("Não foi possível obter resposta do servidor");
      setMessages((prev) => [
        ...prev,
        {
          id: `e-${Date.now()}`,
          role: "error",
          content: `Não foi possível concluir a consulta: ${message}`,
          meta: "Falha temporária na conexão",
        },
      ]);
    } finally {
      window.clearTimeout(timeoutId);
      if (abortControllerRef.current === controller) {
        abortControllerRef.current = null;
        setLoading(false);
        composerRef.current?.focus();
      }
    }
  }

  function handleSelectPreset(preset: TacticalPreset) {
    setSidebarOpen(false);
    void sendMessage(preset.prompt, {
      presetId: preset.id,
      preserveRawPrompt: preset.preserveRawPrompt,
    });
  }

  function handleSelectCodexCard(card: CodexCardItem) {
    void sendMessage(card.prompt, {
      presetId: card.presetId,
      preserveRawPrompt: card.preserveRawPrompt,
    });
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setActivePresetId(null);
    void sendMessage(input);
  }

  function handleComposerKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      if (!loading && input.trim()) {
        setActivePresetId(null);
        void sendMessage(input);
      }
    }
  }

  const activeContextTag =
    character.applyToPrompt && (character.vocation || character.level.trim())
      ? formatContextTag(character)
      : "";

  return (
    <div className="flex h-full bg-background text-foreground overflow-hidden">
      <Toaster />

      <Sidebar
        open={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
        presets={TACTICAL_PRESETS}
        searchTerm={searchTerm}
        onSearchChange={setSearchTerm}
        searchInputRef={searchInputRef}
        activePresetId={activePresetId}
        onSelectPreset={handleSelectPreset}
        character={character}
        onCharacterChange={setCharacter}
        onNewSession={() => handleNewSession(true)}
        onOpenInspector={() => setInspectorOpen(true)}
        onOpenCommandPalette={() => setCommandOpen(true)}
      />

      <main className="flex min-w-0 flex-1 flex-col">
        <header className="flex h-14 shrink-0 items-center justify-between gap-3 border-b border-border bg-surface/75 px-4 sm:px-6">
          <div className="flex items-center gap-3 min-w-0">
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="md:hidden"
              onClick={() => setSidebarOpen(true)}
              aria-label="Abrir navegação"
            >
              <Menu className="h-4 w-4" strokeWidth={1.5} />
            </Button>

            <div className="flex items-center gap-2.5 min-w-0">
              <span className="truncate font-display text-sm font-semibold text-foreground">
                Companheiro de Caça & Quests
              </span>
              {activeContextTag && (
                <Badge variant="accent" className="hidden sm:inline-flex">
                  {activeContextTag}
                </Badge>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setCommandOpen(true)}
              title="Abrir busca rápida (Ctrl+K)"
            >
              <Search className="h-4 w-4 text-muted-foreground" strokeWidth={1.5} />
              <span className="hidden sm:inline">Buscar</span>
              <kbd className="hidden md:inline rounded border border-border bg-surface px-1.5 py-0.5 font-mono text-[10px] text-muted tabular-nums">
                Ctrl K
              </kbd>
            </Button>

            {messages.length > 0 && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => handleNewSession(true)}
                title="Iniciar nova conversa"
              >
                <Trash2 className="h-4 w-4" strokeWidth={1.5} />
                <span className="hidden sm:inline">Nova conversa</span>
              </Button>
            )}
          </div>
        </header>

        <div className="flex-1 overflow-y-auto">
          {messages.length === 0 ? (
            <CodexStage
              health={health}
              onSelectCard={handleSelectCodexCard}
              onSelectQuickStarter={(prompt, presetId) =>
                void sendMessage(prompt, { presetId })
              }
            />
          ) : (
            <ChatThread
              messages={messages}
              loading={loading}
              onFollowUp={(prompt) => void sendMessage(prompt, { preserveRawPrompt: true })}
            />
          )}
          <div ref={scrollAnchorRef} />
        </div>

        <footer className="shrink-0 border-t border-border bg-surface/85 px-4 py-3 sm:px-6">
          <form onSubmit={handleSubmit} className="mx-auto max-w-[760px] space-y-2">
            <div className="flex items-end gap-2 rounded-2xl border border-border-strong bg-card p-2 focus-within:border-accent">
              <textarea
                ref={composerRef}
                rows={1}
                value={input}
                onChange={handleInputChange}
                onKeyDown={handleComposerKeyDown}
                placeholder={ROTATING_PLACEHOLDERS[placeholderIndex]}
                className="max-h-38 min-h-[38px] flex-1 resize-none bg-transparent px-2.5 py-2 text-sm text-foreground placeholder:text-muted focus:outline-none"
              />

              <Button
                type="submit"
                size="icon"
                disabled={loading || !input.trim()}
                aria-label="Enviar pergunta"
                className="h-9 w-9 shrink-0 rounded-xl"
              >
                <ArrowUp className="h-4 w-4" strokeWidth={1.5} />
              </Button>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 px-1 text-[11px] text-muted">
              <span>Enter envia · Shift+Enter quebra linha</span>
              <span>
                {activeContextTag
                  ? `Considerando seu perfil: ${activeContextTag}`
                  : "Histórico mantido nesta conversa"}
              </span>
            </div>
          </form>
        </footer>
      </main>

      <CommandPalette
        open={commandOpen}
        onOpenChange={setCommandOpen}
        presets={TACTICAL_PRESETS}
        onSelectPrompt={(prompt, opts) => void sendMessage(prompt, opts)}
        onNewSession={() => handleNewSession(true)}
        onClearCharacter={() => {
          setCharacter({ vocation: "", level: "", applyToPrompt: true });
          toast("Perfil do personagem limpo");
        }}
        onOpenInspector={() => setInspectorOpen(true)}
      />

      <InspectorDialog
        open={inspectorOpen}
        onOpenChange={setInspectorOpen}
        webhookUrl={webhookUrl}
        onWebhookUrlChange={updateWebhookUrl}
        onResetWebhookUrl={resetWebhookUrl}
        sessionId={sessionId}
        lastResponse={lastResponse}
        health={health}
        onTestGuardrail={() =>
          void sendMessage(
            "Explique o que é uma árvore binária de busca e dê um exemplo em Python.",
            { presetId: "CT04", preserveRawPrompt: true }
          )
        }
      />
    </div>
  );
}

export default App;
