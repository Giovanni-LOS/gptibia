import {
  BookOpen,
  Compass,
  FileCode2,
  Flame,
  Layers,
  Plus,
  Radio,
  RotateCcw,
  Search,
  ShieldAlert,
  Skull,
  Sword,
  X,
} from "lucide-react";
import { BrandMark } from "./BrandMark";

const ICON_MAP = {
  skull: Skull,
  sword: Sword,
  book: BookOpen,
  flame: Flame,
  radio: Radio,
  layers: Layers,
  compass: Compass,
  shield: ShieldAlert,
};

export function Sidebar({
  open,
  onClose,
  presets,
  searchTerm,
  onSearchChange,
  searchInputRef,
  activePresetId,
  onSelectPreset,
  sessionId,
  onNewSession,
  webhookUrl,
  onWebhookUrlChange,
  onResetWebhookUrl,
  onOpenInspector,
}) {
  const filtered = presets.filter((item) => {
    const q = searchTerm.trim().toLowerCase();
    if (!q) return true;
    return (
      item.label.toLowerCase().includes(q) ||
      item.category.toLowerCase().includes(q) ||
      item.id.toLowerCase().includes(q)
    );
  });

  return (
    <aside className={`sidebar ${open ? "is-open" : ""}`} aria-label="Navegação do códice">
      <div className="sidebar-brand">
        <div className="brand-identity">
          <BrandMark size={20} />
          <span className="brand-wordmark">GPTibia</span>
        </div>
        <button
          type="button"
          className="icon-btn mobile-only"
          onClick={onClose}
          aria-label="Fechar painel"
        >
          <X size={16} strokeWidth={1.5} />
        </button>
      </div>

      <div className="sidebar-search">
        <Search size={16} strokeWidth={1.5} className="search-icon" />
        <input
          ref={searchInputRef}
          type="search"
          value={searchTerm}
          onChange={(e) => onSearchChange(e.target.value)}
          placeholder="Filtrar consultas"
          aria-label="Filtrar consultas"
        />
        <kbd className="keycap">/</kbd>
      </div>

      <div className="nav-group">
        <div className="nav-heading">Casos de uso</div>
        <ul className="nav-list">
          {filtered.map((preset) => {
            const Icon = ICON_MAP[preset.icon] || BookOpen;
            const isActive = activePresetId === preset.id;
            return (
              <li key={preset.id}>
                <button
                  type="button"
                  className={`nav-row ${isActive ? "is-active" : ""}`}
                  onClick={() => onSelectPreset(preset)}
                >
                  <span className="nav-icon-slot">
                    <Icon size={16} strokeWidth={1.5} />
                  </span>
                  <span className="nav-label">{preset.label}</span>
                  <span className="nav-code">{preset.id}</span>
                </button>
              </li>
            );
          })}
          {filtered.length === 0 && (
            <li className="nav-empty">Nenhuma consulta encontrada</li>
          )}
        </ul>
      </div>

      <div className="nav-group">
        <div className="nav-heading-row">
          <span className="nav-heading">Sessão e rota HTTP</span>
          <button
            type="button"
            className="text-action"
            onClick={onNewSession}
            title="Iniciar nova memória de conversa"
          >
            <Plus size={16} strokeWidth={1.5} />
            <span>Nova</span>
          </button>
        </div>

        <div className="config-stack">
          <label className="field-label" htmlFor="sessionIdField">
            Session ID
          </label>
          <input
            id="sessionIdField"
            className="mono-field"
            type="text"
            value={sessionId}
            readOnly
          />

          <label className="field-label" htmlFor="webhookUrlField">
            Webhook POST
          </label>
          <div className="field-row">
            <input
              id="webhookUrlField"
              className="mono-field"
              type="url"
              value={webhookUrl}
              onChange={(e) => onWebhookUrlChange(e.target.value)}
            />
            <button
              type="button"
              className="icon-btn"
              onClick={onResetWebhookUrl}
              title="Restaurar rota padrão"
              aria-label="Restaurar rota padrão"
            >
              <RotateCcw size={16} strokeWidth={1.5} />
            </button>
          </div>

          <button type="button" className="secondary-btn full" onClick={onOpenInspector}>
            <FileCode2 size={16} strokeWidth={1.5} />
            <span>Contrato HTTP</span>
          </button>
        </div>
      </div>

      <footer className="sidebar-footer">
        <a
          href="https://github.com/Giovanni-LOS/gptibia"
          target="_blank"
          rel="noopener noreferrer"
        >
          Repositório Giovanni-LOS/gptibia
        </a>
        <span className="footer-meta">DAIA · Telegram e Web unificados</span>
      </footer>
    </aside>
  );
}
