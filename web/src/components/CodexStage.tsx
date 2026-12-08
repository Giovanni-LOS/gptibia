import { ArrowUpRight, FileCode2, Sparkles } from "lucide-react";
import type { CodexCardItem, HealthResponse } from "@/types/chat";
import { CODEX_TABS } from "@/data/tibiaCodex";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

interface CodexStageProps {
  health: HealthResponse | null;
  onSelectCard: (card: CodexCardItem) => void;
  onOpenInspector: () => void;
}

export function CodexStage({ health, onSelectCard, onOpenInspector }: CodexStageProps) {
  const annihilatorCard = CODEX_TABS[0].cards[0];

  return (
    <div className="mx-auto w-full max-w-[920px] px-4 py-6 sm:px-6 sm:py-8">
      <section className="grid grid-cols-1 items-center gap-8 lg:grid-cols-[1.08fr_0.92fr]">
        <div className="space-y-4">
          <Badge variant={health ? "success" : "accent"}>
            <span
              className={`h-1.5 w-1.5 rounded-full ${health ? "bg-success" : "bg-accent"}`}
              aria-hidden="true"
            />
            <span>
              {health ? "TibiaWiki + Supabase + TibiaData ativos" : "Agente tático conectado ao n8n"}
            </span>
          </Badge>

          <h1 className="font-display text-3xl font-semibold leading-[1.15] tracking-tight text-foreground sm:text-4xl">
            Suporte tático em tempo real para hunts e quests
          </h1>

          <p className="max-w-xl text-sm leading-relaxed text-muted-foreground">
            Consulte fraquezas elementais, atributos verificados de equipamentos, preparação de quests
            e status ao vivo de servidores em uma única conversa com memória por sessão.
          </p>

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <Button type="button" onClick={() => onSelectCard(annihilatorCard)}>
              <Sparkles className="h-4 w-4" strokeWidth={1.5} />
              <span>Consultar Annihilator</span>
            </Button>

            <Button type="button" variant="secondary" onClick={onOpenInspector}>
              <FileCode2 className="h-4 w-4 text-accent" strokeWidth={1.5} />
              <span>Contrato & Base de Dados</span>
            </Button>
          </div>
        </div>

        <div className="flex justify-center lg:justify-end">
          <img
            src="./codex-hero.webp"
            alt="Tomos de bestiário, espada de aço e bússola tática em mesa escura"
            className="hero-artwork aspect-video w-full max-w-[440px] rounded-xl object-cover"
          />
        </div>
      </section>

      <section className="mt-8">
        <Tabs defaultValue="quests">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-base font-semibold text-foreground">
                Explorar por categoria tática
              </h2>
              <p className="text-xs text-muted-foreground">
                Selecione um tópico verificado ou digite sua dúvida livremente abaixo
              </p>
            </div>

            <TabsList>
              {CODEX_TABS.map((tab) => (
                <TabsTrigger key={tab.id} value={tab.id}>
                  {tab.label}
                </TabsTrigger>
              ))}
            </TabsList>
          </div>

          {CODEX_TABS.map((tab) => (
            <TabsContent key={tab.id} value={tab.id}>
              <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
                {tab.cards.map((card) => (
                  <button
                    key={card.id}
                    type="button"
                    onClick={() => onSelectCard(card)}
                    className="group flex flex-col justify-between rounded-xl border border-border bg-card p-4 text-left transition-colors hover:border-border-strong hover:bg-card-raised cursor-pointer"
                  >
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <h3 className="font-display text-sm font-semibold text-foreground">
                          {card.title}
                        </h3>
                        <Badge>{card.badge}</Badge>
                      </div>

                      <p className="mt-2 font-mono text-xs text-accent tabular-nums">
                        {card.metric}
                      </p>

                      <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
                        {card.summary}
                      </p>
                    </div>

                    <div className="mt-4 flex items-center justify-between border-t border-border pt-3 text-xs font-medium text-muted-foreground group-hover:text-foreground">
                      <span>Enviar consulta</span>
                      <ArrowUpRight className="h-4 w-4 text-muted group-hover:text-accent" strokeWidth={1.5} />
                    </div>
                  </button>
                ))}
              </div>
            </TabsContent>
          ))}
        </Tabs>
      </section>
    </div>
  );
}
