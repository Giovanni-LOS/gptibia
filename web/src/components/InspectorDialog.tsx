import { useState } from "react";
import { Check, Copy, Database, RotateCcw, Webhook } from "lucide-react";
import type { HealthResponse, WebhookResponsePayload } from "@/types/chat";
import { DEFAULT_WEBHOOK_URL, HEALTH_URL } from "@/data/tibiaCodex";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

interface InspectorDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  webhookUrl: string;
  onWebhookUrlChange: (url: string) => void;
  onResetWebhookUrl: () => void;
  sessionId: string;
  lastResponse: WebhookResponsePayload | null;
  health: HealthResponse | null;
}

export function InspectorDialog({
  open,
  onOpenChange,
  webhookUrl,
  onWebhookUrlChange,
  onResetWebhookUrl,
  sessionId,
  lastResponse,
  health,
}: InspectorDialogProps) {
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const requestExample = JSON.stringify(
    {
      message: "Os demons da Annihilator são diferentes?",
      sessionId,
    },
    null,
    2
  );

  const responseExample = JSON.stringify(
    lastResponse ?? {
      ok: true,
      agent: "GPTibia",
      sessionId,
      question: "Os demons da Annihilator são diferentes?",
      reply: "Resposta em Markdown com fontes RAG + PostgreSQL + TibiaData...",
      sources: {
        rag: "Supabase pgvector (public.documents)",
        structured: "PostgreSQL schema tibiawiki",
        realtime: "TibiaData API v4",
      },
    },
    null,
    2
  );

  async function copyBlock(key: string, value: string) {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey((prev) => (prev === key ? null : prev)), 1500);
    } catch {
      // Clipboard API unavailable.
    }
  }

  const counts = health?.counts;
  const databaseStats = [
    { label: "Documentos RAG", value: counts?.rag_documents ?? 2611 },
    { label: "Chunks vetoriais", value: counts?.rag_chunks ?? 2626 },
    { label: "Criaturas", value: counts?.creatures ?? 2115 },
    { label: "Itens", value: counts?.items ?? 9627 },
    { label: "Quests", value: counts?.quests ?? 368 },
    { label: "Magias", value: counts?.spells ?? 180 },
    { label: "NPCs", value: counts?.npcs ?? 126 },
    { label: "Imbuements", value: counts?.imbuements ?? 36 },
  ];

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Contrato HTTP & Base de Conhecimento</DialogTitle>
          <DialogDescription>
            Configuração do endpoint n8n (EA2/EA3) e telemetria verificada no Supabase
          </DialogDescription>
        </DialogHeader>

        <div className="overflow-y-auto px-6 py-5">
          <Tabs defaultValue="contract">
            <TabsList>
              <TabsTrigger value="contract" className="gap-1.5">
                <Webhook className="h-4 w-4 text-accent" strokeWidth={1.5} />
                <span>Contrato HTTP</span>
              </TabsTrigger>
              <TabsTrigger value="architecture" className="gap-1.5">
                <Database className="h-4 w-4 text-accent" strokeWidth={1.5} />
                <span>Base & Arquitetura</span>
              </TabsTrigger>
            </TabsList>

            <TabsContent value="contract" className="space-y-4">
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <label htmlFor="webhook-url-input" className="text-xs font-medium text-foreground">
                    Endpoint POST do Webhook n8n
                  </label>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={onResetWebhookUrl}
                    disabled={webhookUrl === DEFAULT_WEBHOOK_URL}
                  >
                    <RotateCcw className="h-4 w-4" strokeWidth={1.5} />
                    <span>Restaurar padrão</span>
                  </Button>
                </div>

                <Input
                  id="webhook-url-input"
                  type="url"
                  value={webhookUrl}
                  onChange={(e) => onWebhookUrlChange(e.target.value)}
                  className="font-mono text-xs"
                />
              </div>

              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-medium text-muted-foreground">
                      Payload de entrada
                    </span>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => copyBlock("req", requestExample)}
                      className="h-7 px-2 text-xs"
                    >
                      {copiedKey === "req" ? (
                        <Check className="h-4 w-4 text-success" strokeWidth={1.5} />
                      ) : (
                        <Copy className="h-4 w-4" strokeWidth={1.5} />
                      )}
                      <span>Copiar</span>
                    </Button>
                  </div>
                  <pre className="max-h-60 overflow-auto rounded-xl border border-border bg-surface p-3 font-mono text-xs text-foreground">
                    {requestExample}
                  </pre>
                </div>

                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-medium text-muted-foreground">
                      {lastResponse ? "Última resposta ao vivo" : "Formato esperado (HTTP 200)"}
                    </span>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => copyBlock("res", responseExample)}
                      className="h-7 px-2 text-xs"
                    >
                      {copiedKey === "res" ? (
                        <Check className="h-4 w-4 text-success" strokeWidth={1.5} />
                      ) : (
                        <Copy className="h-4 w-4" strokeWidth={1.5} />
                      )}
                      <span>Copiar</span>
                    </Button>
                  </div>
                  <pre className="max-h-60 overflow-auto rounded-xl border border-border bg-surface p-3 font-mono text-xs text-foreground">
                    {responseExample}
                  </pre>
                </div>
              </div>
            </TabsContent>

            <TabsContent value="architecture" className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border bg-surface p-3">
                <div className="space-y-0.5">
                  <p className="text-xs font-medium text-foreground">Endpoint de saúde Supabase</p>
                  <p className="font-mono text-[11px] text-muted-foreground break-all">
                    {HEALTH_URL}
                  </p>
                </div>
                <Badge variant={health ? "success" : "default"}>
                  {health ? `Status: ${health.status}` : "Snapshot offline"}
                </Badge>
              </div>

              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                {databaseStats.map((stat) => (
                  <div
                    key={stat.label}
                    className="rounded-xl border border-border bg-surface p-3"
                  >
                    <p className="font-mono text-lg font-semibold text-foreground tabular-nums">
                      {stat.value.toLocaleString("pt-BR")}
                    </p>
                    <p className="mt-1 text-xs text-muted-foreground">{stat.label}</p>
                  </div>
                ))}
              </div>

              <div className="rounded-xl border border-border bg-surface p-4 text-xs leading-relaxed text-muted-foreground space-y-1.5">
                <p className="font-medium text-foreground">Camadas consultadas pelo AI Agent</p>
                <p>
                  1. Busca semântica RAG em <code className="font-mono text-accent">public.documents</code> (text-embedding-3-small).
                </p>
                <p>
                  2. Consulta relacional read-only no schema <code className="font-mono text-accent">tibiawiki</code> via Edge Function REST.
                </p>
                <p>
                  3. Dados ao vivo de mundos, personagens e eventos via <code className="font-mono text-accent">TibiaData API v4</code>.
                </p>
              </div>
            </TabsContent>
          </Tabs>
        </div>
      </DialogContent>
    </Dialog>
  );
}
