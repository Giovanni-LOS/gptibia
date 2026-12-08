import type { RefObject } from "react";
import {
  BookOpen,
  Compass,
  Flame,
  Info,
  Layers,
  Plus,
  Radio,
  Search,
  Skull,
  Sword,
  UserCheck,
  Users,
  X,
} from "lucide-react";
import { cn } from "@/lib/utils";
import type {
  CharacterContext,
  PresetGroup,
  PresetIconName,
  TacticalPreset,
  Vocation,
} from "@/types/chat";
import { VOCATION_OPTIONS } from "@/data/tibiaCodex";
import { GPTibiaLogo } from "@/components/GPTibiaLogo";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";

interface SidebarProps {
  open: boolean;
  onClose: () => void;
  presets: TacticalPreset[];
  searchTerm: string;
  onSearchChange: (value: string) => void;
  searchInputRef: RefObject<HTMLInputElement | null>;
  activePresetId: string | null;
  onSelectPreset: (preset: TacticalPreset) => void;
  character: CharacterContext;
  onCharacterChange: (next: CharacterContext) => void;
  onNewSession: () => void;
  onOpenInspector: () => void;
  onOpenCommandPalette: () => void;
}

const PRESET_GROUPS: PresetGroup[] = [
  "Quests & Caçadas",
  "Monstros & Equipamentos",
  "Servidores ao Vivo",
];

function PresetIcon({ name }: { name: PresetIconName }) {
  const props = { className: "h-4 w-4 text-muted-foreground shrink-0", strokeWidth: 1.5 };
  switch (name) {
    case "skull":
      return <Skull {...props} />;
    case "sword":
      return <Sword {...props} />;
    case "book":
      return <BookOpen {...props} />;
    case "flame":
      return <Flame {...props} />;
    case "radio":
      return <Radio {...props} />;
    case "layers":
      return <Layers {...props} />;
    case "compass":
      return <Compass {...props} />;
    case "users":
      return <Users {...props} />;
  }
}

export function Sidebar({
  open,
  onClose,
  presets,
  searchTerm,
  onSearchChange,
  searchInputRef,
  activePresetId,
  onSelectPreset,
  character,
  onCharacterChange,
  onNewSession,
  onOpenInspector,
  onOpenCommandPalette,
}: SidebarProps) {
  const normalized = searchTerm.trim().toLowerCase();
  const filteredPresets = presets.filter((item) => {
    if (!normalized) return true;
    return (
      item.label.toLowerCase().includes(normalized) ||
      item.tag.toLowerCase().includes(normalized) ||
      item.group.toLowerCase().includes(normalized) ||
      item.prompt.toLowerCase().includes(normalized)
    );
  });

  const hasContext = Boolean(character.vocation || character.level.trim());
  const selectValue = character.vocation === "" ? "none" : character.vocation;

  return (
    <>
      {open && (
        <div
          className="fixed inset-0 z-30 bg-black/60 md:hidden"
          onClick={onClose}
          aria-hidden="true"
        />
      )}

      <aside
        className={cn(
          "fixed inset-y-0 left-0 z-40 flex w-[280px] shrink-0 flex-col border-r border-border bg-surface transition-transform duration-200 md:static md:translate-x-0",
          open ? "translate-x-0" : "-translate-x-full"
        )}
        aria-label="Navegação lateral do GPTibia"
      >
        <div className="flex items-center justify-between px-4 py-4">
          <GPTibiaLogo />
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="md:hidden"
            onClick={onClose}
            aria-label="Fechar menu"
          >
            <X className="h-4 w-4" strokeWidth={1.5} />
          </Button>
        </div>

        <Separator />

        <div className="px-4 py-3">
          <div className="overflow-hidden rounded-xl border border-border bg-card p-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs font-medium text-foreground">
                <UserCheck className="h-4 w-4 text-accent shrink-0" strokeWidth={1.5} />
                <span>Seu personagem</span>
              </div>
              {hasContext && (
                <button
                  type="button"
                  onClick={() =>
                    onCharacterChange({ vocation: "", level: "", applyToPrompt: true })
                  }
                  className="text-xs text-muted-foreground hover:text-foreground cursor-pointer"
                >
                  Limpar
                </button>
              )}
            </div>

            <div className="mt-2.5 space-y-2">
              <Select
                value={selectValue}
                onValueChange={(val) =>
                  onCharacterChange({
                    ...character,
                    vocation: (val === "none" ? "" : val) as Vocation,
                  })
                }
              >
                <SelectTrigger aria-label="Vocação do personagem" className="h-8 w-full text-xs">
                  <SelectValue placeholder="Vocação" />
                </SelectTrigger>
                <SelectContent>
                  {VOCATION_OPTIONS.map((opt) => (
                    <SelectItem key={opt.short} value={opt.value || "none"} className="text-xs">
                      {opt.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>

              <div className="flex items-center gap-2">
                <div className="relative flex w-24 shrink-0 items-center">
                  <span className="pointer-events-none absolute left-2.5 font-mono text-[11px] text-muted">
                    Lv
                  </span>
                  <Input
                    type="text"
                    inputMode="numeric"
                    aria-label="Level do personagem"
                    placeholder="200"
                    maxLength={4}
                    value={character.level}
                    onChange={(e) =>
                      onCharacterChange({
                        ...character,
                        level: e.target.value.replace(/[^0-9]/g, ""),
                      })
                    }
                    className="h-8 w-full pl-8 pr-2 text-xs font-mono tabular-nums"
                  />
                </div>

                <label className="flex min-w-0 flex-1 items-center justify-end gap-1.5 text-[11px] text-muted-foreground cursor-pointer select-none">
                  <span className="truncate">Usar no chat</span>
                  <input
                    type="checkbox"
                    checked={character.applyToPrompt}
                    onChange={(e) =>
                      onCharacterChange({ ...character, applyToPrompt: e.target.checked })
                    }
                    className="h-3.5 w-3.5 shrink-0 rounded accent-[#d99b38] cursor-pointer"
                  />
                </label>
              </div>
            </div>
          </div>
        </div>

        <div className="px-4 pb-2 space-y-2">
          <div className="relative flex items-center">
            <Search
              className="pointer-events-none absolute left-3 h-4 w-4 text-muted"
              strokeWidth={1.5}
            />
            <Input
              ref={searchInputRef}
              type="search"
              placeholder="Filtrar atalhos"
              value={searchTerm}
              onChange={(e) => onSearchChange(e.target.value)}
              className="h-8 pl-9 pr-9 text-xs"
            />
            <kbd className="pointer-events-none absolute right-2.5 rounded border border-border bg-card px-1.5 py-0.5 font-mono text-[10px] text-muted tabular-nums">
              /
            </kbd>
          </div>

          <button
            type="button"
            onClick={onOpenCommandPalette}
            className="flex w-full items-center justify-between rounded-lg border border-border bg-card/70 px-2.5 py-1.5 text-[11px] text-muted-foreground hover:bg-card-raised hover:text-foreground transition-colors cursor-pointer"
          >
            <span>Busca rápida em tudo</span>
            <kbd className="rounded border border-border bg-surface px-1.5 py-0.5 font-mono text-[10px] text-muted tabular-nums">
              Ctrl K
            </kbd>
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-2 space-y-4">
          {PRESET_GROUPS.map((groupName) => {
            const items = filteredPresets.filter((p) => p.group === groupName);
            if (items.length === 0) return null;

            return (
              <div key={groupName}>
                <p className="px-2 pb-1.5 text-xs font-medium text-muted">{groupName}</p>
                <div className="space-y-1">
                  {items.map((preset) => {
                    const isActive = activePresetId === preset.id;
                    return (
                      <button
                        key={preset.id}
                        type="button"
                        onClick={() => onSelectPreset(preset)}
                        className={cn(
                          "w-full flex items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-left text-xs transition-colors cursor-pointer",
                          isActive
                            ? "bg-card-raised text-foreground border border-border-strong"
                            : "text-muted-foreground hover:bg-white/[0.04] hover:text-foreground border border-transparent"
                        )}
                      >
                        <span className="flex items-center gap-2.5 min-w-0">
                          <PresetIcon name={preset.icon} />
                          <span className="truncate font-medium">{preset.label}</span>
                        </span>
                        <span className="shrink-0 font-mono text-[11px] text-muted tabular-nums">
                          {preset.tag}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}

          {filteredPresets.length === 0 && (
            <p className="px-2 py-4 text-xs text-muted">
              Nenhum atalho encontrado para "{searchTerm}".
            </p>
          )}
        </nav>

        <Separator />

        <div className="p-3 space-y-2">
          <div className="grid grid-cols-2 gap-2">
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={onNewSession}
              className="justify-start gap-1.5"
            >
              <Plus className="h-4 w-4 text-muted-foreground" strokeWidth={1.5} />
              <span>Nova conversa</span>
            </Button>

            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={onOpenInspector}
              className="justify-start gap-1.5 border border-border"
            >
              <Info className="h-4 w-4 text-muted-foreground" strokeWidth={1.5} />
              <span>Sobre & API</span>
            </Button>
          </div>
        </div>
      </aside>
    </>
  );
}
