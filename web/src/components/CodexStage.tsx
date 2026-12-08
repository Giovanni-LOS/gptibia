import { motion } from "motion/react";
import { ArrowUpRight, Compass, Flame } from "lucide-react";
import type { CodexCardItem, HealthResponse } from "@/types/chat";
import { CODEX_TABS, QUICK_STARTERS } from "@/data/tibiaCodex";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

interface CodexStageProps {
  health: HealthResponse | null;
  onSelectCard: (card: CodexCardItem) => void;
  onSelectQuickStarter: (prompt: string, presetId?: string) => void;
}

export function CodexStage({
  health,
  onSelectCard,
  onSelectQuickStarter,
}: CodexStageProps) {
  const annihilatorCard = CODEX_TABS[0].cards[0];
  const dragonLordCard = CODEX_TABS[1].cards[0];

  return (
    <div className="bg-codex-grid min-h-full">
      <div className="mx-auto w-full max-w-[960px] px-4 py-6 sm:px-6 sm:py-9">
        <motion.section
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.2, ease: "easeOut" }}
          className="grid grid-cols-1 items-center gap-8 lg:grid-cols-[1.08fr_0.92fr]"
        >
          <div className="space-y-4">
            <Badge variant={health ? "success" : "default"}>
              <span
                className={`h-1.5 w-1.5 rounded-full ${health ? "bg-success" : "bg-accent"}`}
                aria-hidden="true"
              />
              <span>
                {health
                  ? "Oráculo pronto · Enciclopédia e mundos online"
                  : "Oráculo pronto para tirar suas dúvidas"}
              </span>
            </Badge>

            <h1 className="font-display text-3xl font-semibold leading-[1.12] tracking-tight text-foreground sm:text-4xl">
              Planeje sua próxima hunt com precisão
            </h1>

            <p className="max-w-xl text-sm leading-relaxed text-muted-foreground">
              Consulte fraquezas elementais, atributos reais de armas e armaduras, detalhes de
              quests perigosas e servidores ao vivo em uma conversa rápida.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <Button type="button" onClick={() => onSelectCard(annihilatorCard)}>
                <Compass className="h-4 w-4" strokeWidth={1.5} />
                <span>Explorar Annihilator</span>
              </Button>

              <Button
                type="button"
                variant="secondary"
                onClick={() => onSelectCard(dragonLordCard)}
              >
                <Flame className="h-4 w-4 text-accent" strokeWidth={1.5} />
                <span>Fraquezas do Dragon Lord</span>
              </Button>
            </div>

            <div className="flex flex-wrap items-center gap-2 pt-1">
              <span className="text-xs text-muted">Experimente:</span>
              {QUICK_STARTERS.map((chip) => (
                <button
                  key={chip.label}
                  type="button"
                  onClick={() => onSelectQuickStarter(chip.prompt, chip.presetId)}
                  className="rounded-lg border border-border bg-card px-2.5 py-1 text-xs text-muted-foreground transition-colors hover:border-border-strong hover:bg-card-raised hover:text-foreground cursor-pointer"
                >
                  {chip.label}
                </button>
              ))}
            </div>
          </div>

          <div className="flex justify-center lg:justify-end">
            <div className="w-full max-w-[440px] overflow-hidden rounded-2xl border border-border bg-surface p-2">
              <img
                src="./codex-hero.webp"
                alt="Tomos de bestiário, espada de aço e bússola tática em mesa escura"
                className="hero-artwork aspect-video w-full rounded-xl object-cover"
              />
            </div>
          </div>
        </motion.section>

        <section className="mt-9">
          <Tabs defaultValue="quests">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-display text-base font-semibold text-foreground">
                  Dúvidas frequentes dos jogadores
                </h2>
                <p className="text-xs text-muted-foreground">
                  Clique em um tema abaixo para começar ou pergunte diretamente no campo final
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
                        <span>Perguntar agora</span>
                        <ArrowUpRight
                          className="h-4 w-4 text-muted group-hover:text-accent"
                          strokeWidth={1.5}
                        />
                      </div>
                    </button>
                  ))}
                </div>
              </TabsContent>
            ))}
          </Tabs>
        </section>
      </div>
    </div>
  );
}
