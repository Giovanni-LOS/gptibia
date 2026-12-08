import { useEffect } from "react";
import { X } from "lucide-react";

export function InspectorModal({ open, onClose, webhookUrl, sessionId, lastResponse }) {
  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;

  const requestExample = {
    method: "POST",
    url: webhookUrl,
    headers: { "Content-Type": "application/json" },
    body: {
      message: "Os demons da Annihilator são diferentes e quais são as recompensas da quest?",
      sessionId,
    },
  };

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="inspectorTitle"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="modal-panel">
        <div className="modal-header">
          <div>
            <h2 id="inspectorTitle" className="modal-title">
              Contrato HTTP do Webhook
            </h2>
            <p className="modal-subtitle">
              Integração direta com o workflow unificado no n8n
            </p>
          </div>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Fechar">
            <X size={16} strokeWidth={1.5} />
          </button>
        </div>

        <div className="modal-section">
          <div className="modal-label">Requisição POST</div>
          <pre className="code-surface">{JSON.stringify(requestExample, null, 2)}</pre>
        </div>

        <div className="modal-section">
          <div className="modal-label">Última resposta JSON</div>
          <pre className="code-surface">
            {lastResponse
              ? JSON.stringify(lastResponse, null, 2)
              : "Envie uma consulta para inspecionar o JSON retornado pelo Webhook"}
          </pre>
        </div>
      </div>
    </div>
  );
}
