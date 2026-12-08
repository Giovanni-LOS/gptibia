import { useState } from "react";
import { toast } from "sonner";
import { Check, Copy, Database, RotateCcw, ShieldAlert, Webhook } from "lucide-react";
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
  onTestGuardrail: () => void;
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
  onTestGuardrail,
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
      reply: "Resposta em Markdown com dados verificados...",
    },
    null,
    2
  );

  async function copyBlock(key: string, value: string) {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedKey(key);
      toast.success("JSON copiado");
      setTimeout(() => setCopiedKey((prev) => (prev === key ? null : prev)), 1500);
    } catch {
      toast.error("Não foi possível copiar o conteúdo");
    }
  }

  const counts = health?.counts;
  const databaseStats = [
    { label: "Guias indexados", value: counts?.rag_documents ?? 2611 },
    { label: "Trechos vetoriais", value: counts?.rag_chunks ?? 2626 },
    { label: "Criaturas", value: counts?.creatures ?? 2115 },
    { label: "Itens", value: counts?.items ?? 9627 },
    { label: "Quests", value: counts?.quests ?? 368 },
    { label: "Magias", value: counts?.spells ?? 195 },
    { label: "NPCs", value: counts?.npcs ?? 1231 },
    { label: "Imbuements", value: counts?.imbuements ?? 72 },
  ];

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Sobre o Oráculo & Contrato Técnico</DialogTitle>
          <DialogDescription>
            Painel opcional para desenvolvedores e avaliação acadêmica (endpoint HTTP e cobertura da base)
          </DialogDescription>
        </DialogHeader>

        <div className="overflow-y-auto px-6 py-5">
          <Tabs defaultValue="architecture">
            <TabsList>
              <TabsTrigger value="architecture" className="gap-1.5">
                <Database className="h-4 w-4 text-accent" strokeWidth={1.5} />
                <span>Cobertura da Base</span>
              </TabsTrigger>
              <TabsTrigger value="contract" className="gap-1.5">
                <Webhook className="h-4 w-4 text-accent" strokeWidth={1.5} />
                <span>API & Webhook</span>
              </TabsTrigger>
            </TabsList>

            <TabsContent value="architecture" className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border bg-surface p-3">
                <div className="space-y-0.5">
                  <p className="text-xs font-medium text-foreground">Status do serviço de dados</p>
                  <p className="font-mono text-[11px] text-muted-foreground break-all">
                    Sessão atual: {sessionId}
                  </p>
                </div>
                <Badge variant={health ? "success" : "default"}>
                  {health ? `Online (${health.status})` : "Verificando"}
                </Badge>
              </div>

              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                {databaseStats.map((stat) => (
                  <div key={stat.label} className="rounded-xl border border-border bg-surface p-3">
                    <p className="font-mono text-lg font-semibold text-foreground tabular-nums">
                      {stat.value.toLocaleString("pt-BR")}
                    </p>
                    <p className="mt-1 text-xs text-muted-foreground">{stat.label}</p>
                  </div>
                ))}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-surface p-4 text-xs text-muted-foreground">
                <div className="space-y-1">
                  <p className="font-medium text-foreground">Validação de escopo (Guardrail)</p>
                  <p>
                    Dispara uma pergunta propositalmente fora do universo de Tibia para demonstrar
                    a recusa segura do agente.
                  </p>
                </div>
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  onClick={() => {
                    onOpenChange(false);
                    onTestGuardrail();
                  }}
                >
                  <ShieldAlert className="h-4 w-4 text-accent" strokeWidth={1.5} />
                  <span>Testar recusa fora de Tibia</span>
                </Button>
              </div>
            </TabsContent>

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
                <p className="font-mono text-[11px] text-muted break-all">
                  Healthcheck: {HEALTH_URL}
                </p>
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
                      {lastResponse ? "Última resposta ao vivo" : "Formato de retorno (HTTP 200)"}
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
          </Tabs>
        </div>
      </DialogContent>
    </Dialog>
  );
}
