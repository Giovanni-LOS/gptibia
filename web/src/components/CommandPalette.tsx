import { Command } from "cmdk";
import { Compass, Flame, Plus, Radio, Search, Skull, Sword, Terminal, UserX } from "lucide-react";
import type { TacticalPreset } from "@/types/chat";
import { CODEX_TABS } from "@/data/tibiaCodex";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";

interface CommandPaletteProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  presets: TacticalPreset[];
  onSelectPrompt: (prompt: string, options?: { presetId?: string; preserveRawPrompt?: boolean }) => void;
  onNewSession: () => void;
  onClearCharacter: () => void;
  onOpenInspector: () => void;
}

export function CommandPalette({
  open,
  onOpenChange,
  presets,
  onSelectPrompt,
  onNewSession,
  onClearCharacter,
  onOpenInspector,
}: CommandPaletteProps) {
  function runAndClose(action: () => void) {
    onOpenChange(false);
    action();
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="w-[min(600px,92vw)] p-0 overflow-hidden">
        <DialogTitle className="sr-only">Busca rápida de consultas e ações</DialogTitle>
        <Command
          label="Busca rápida no GPTibia"
          className="flex flex-col bg-card text-foreground"
        >
          <div className="flex items-center border-b border-border px-4">
            <Search className="mr-3 h-4 w-4 shrink-0 text-muted" strokeWidth={1.5} />
            <Command.Input
              placeholder="Buscar quests, monstros, armas, servidores ou ações..."
              className="flex h-12 w-full bg-transparent text-sm text-foreground placeholder:text-muted focus:outline-none"
            />
          </div>

          <Command.List className="max-h-[360px] overflow-y-auto p-2 space-y-2">
            <Command.Empty className="py-8 text-center text-xs text-muted-foreground">
              Nenhum resultado encontrado. Pressione Esc e pergunte livremente no chat.
            </Command.Empty>

            <Command.Group heading="Consultas populares" className="px-2 py-1 text-xs font-medium text-muted">
              {presets.map((preset) => (
                <Command.Item
                  key={preset.id}
                  value={`${preset.label} ${preset.group} ${preset.tag} ${preset.prompt}`}
                  onSelect={() =>
                    runAndClose(() =>
                      onSelectPrompt(preset.prompt, {
                        presetId: preset.id,
                        preserveRawPrompt: preset.preserveRawPrompt,
                      })
                    )
                  }
                  className="mt-1 flex items-center justify-between gap-3 rounded-lg px-3 py-2 text-sm text-foreground cursor-pointer aria-selected:bg-card-raised aria-selected:text-foreground"
                >
                  <span className="flex items-center gap-2.5 min-w-0">
                    {preset.group === "Quests & Caçadas" ? (
                      <Skull className="h-4 w-4 text-accent shrink-0" strokeWidth={1.5} />
                    ) : preset.group === "Monstros & Equipamentos" ? (
                      <Sword className="h-4 w-4 text-accent shrink-0" strokeWidth={1.5} />
                    ) : (
                      <Radio className="h-4 w-4 text-accent shrink-0" strokeWidth={1.5} />
                    )}
                    <span className="truncate">{preset.label}</span>
                  </span>
                  <span className="shrink-0 rounded border border-border bg-surface px-1.5 py-0.5 text-[11px] text-muted-foreground">
                    {preset.tag}
                  </span>
                </Command.Item>
              ))}
            </Command.Group>

            <Command.Separator className="h-px bg-border" />

            <Command.Group heading="Tópicos de referência" className="px-2 py-1 text-xs font-medium text-muted">
              {CODEX_TABS.flatMap((tab) =>
                tab.cards.map((card) => (
                  <Command.Item
                    key={card.id}
                    value={`${card.title} ${card.badge} ${card.metric} ${card.summary}`}
                    onSelect={() =>
                      runAndClose(() =>
                        onSelectPrompt(card.prompt, {
                          presetId: card.presetId,
                          preserveRawPrompt: card.preserveRawPrompt,
                        })
                      )
                    }
                    className="mt-1 flex items-center justify-between gap-3 rounded-lg px-3 py-2 text-sm text-foreground cursor-pointer aria-selected:bg-card-raised"
                  >
                    <span className="flex items-center gap-2.5 min-w-0">
                      {tab.id === "bestiary" ? (
                        <Flame className="h-4 w-4 text-muted-foreground shrink-0" strokeWidth={1.5} />
                      ) : (
                        <Compass className="h-4 w-4 text-muted-foreground shrink-0" strokeWidth={1.5} />
                      )}
                      <span className="truncate">{card.title}</span>
                    </span>
                    <span className="shrink-0 font-mono text-[11px] text-muted tabular-nums">
                      {card.metric}
                    </span>
                  </Command.Item>
                ))
              )}
            </Command.Group>

            <Command.Separator className="h-px bg-border" />

            <Command.Group heading="Ações rápidas" className="px-2 py-1 text-xs font-medium text-muted">
              <Command.Item
                value="nova conversa limpar historico"
                onSelect={() => runAndClose(onNewSession)}
                className="mt-1 flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-foreground cursor-pointer aria-selected:bg-card-raised"
              >
                <Plus className="h-4 w-4 text-muted-foreground" strokeWidth={1.5} />
                <span>Iniciar nova conversa</span>
              </Command.Item>

              <Command.Item
                value="limpar perfil vocacao level"
                onSelect={() => runAndClose(onClearCharacter)}
                className="mt-1 flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-foreground cursor-pointer aria-selected:bg-card-raised"
              >
                <UserX className="h-4 w-4 text-muted-foreground" strokeWidth={1.5} />
                <span>Limpar vocação e level</span>
              </Command.Item>

              <Command.Item
                value="sobre api status tecnico contrato json"
                onSelect={() => runAndClose(onOpenInspector)}
                className="mt-1 flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-foreground cursor-pointer aria-selected:bg-card-raised"
              >
                <Terminal className="h-4 w-4 text-muted-foreground" strokeWidth={1.5} />
                <span>Abrir detalhes técnicos e API</span>
              </Command.Item>
            </Command.Group>
          </Command.List>
        </Command>
      </DialogContent>
    </Dialog>
  );
}
