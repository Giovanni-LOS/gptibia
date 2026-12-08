import { ArrowUpRight, FileCode2 } from "lucide-react";

export function CodexEmptyState({ health, onPrimaryAction, onInspect }) {
  const counts = health?.counts || {};
  const stats = [
    {
      label: "Documentos RAG",
      value: counts.rag_documents ?? 2611,
      meta: `${(counts.rag_chunks ?? 2626).toLocaleString("pt-BR")} chunks em pgvector`,
    },
    {
      label: "Criaturas e bosses",
      value: counts.creatures ?? 2115,
      meta: "Bestiário e resistências",
    },
    {
      label: "Itens catalogados",
      value: counts.items ?? 9627,
      meta: "Atributos via item_details",
    },
    {
      label: "Quests indexadas",
      value: counts.quests ?? 368,
      meta: "Perigos e recompensas",
    },
  ];

  return (
    <div className="codex-stage">
      <section className="hero-split">
        <div className="hero-copy">
          <h1 className="hero-title">Consultas de Tibia com fatos verificados</h1>
          <p className="hero-subtitle">
            O GPTibia cruza o corpus vetorial no Supabase, tabelas estruturadas da TibiaWiki e
            telemetria da TibiaData API antes de responder sobre quests, monstros e equipamentos.
          </p>
          <div className="hero-actions">
            <button type="button" className="primary-btn" onClick={onPrimaryAction}>
              <span>Testar Annihilator</span>
              <ArrowUpRight size={16} strokeWidth={1.5} />
            </button>
            <button type="button" className="secondary-btn" onClick={onInspect}>
              <FileCode2 size={16} strokeWidth={1.5} />
              <span>Ver contrato HTTP</span>
            </button>
          </div>
        </div>

        <div className="hero-visual">
          <img
            src="./codex-hero.webp"
            alt="Tomo medieval de bestiário ao lado de uma espada longa de aço e bússola de latão sobre mesa de carvalho escuro"
            className="codex-artwork"
            loading="eager"
          />
        </div>
      </section>

      <section className="telemetry-grid" aria-label="Cobertura da base de conhecimento">
        {stats.map((item) => (
          <div key={item.label} className="stat-card">
            <div className="stat-label">{item.label}</div>
            <div className="stat-value">{Number(item.value).toLocaleString("pt-BR")}</div>
            <div className="stat-meta">{item.meta}</div>
          </div>
        ))}
      </section>
    </div>
  );
}
