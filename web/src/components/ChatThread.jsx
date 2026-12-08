import { useState } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { BookOpen, Check, Copy, CornerDownRight, TriangleAlert, User } from "lucide-react";

function CopyButton({ text }) {
  const [copied, setCopied] = useState(false);

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  }

  return (
    <button
      type="button"
      className="msg-action-btn"
      onClick={handleCopy}
      title="Copiar resposta"
      aria-label="Copiar resposta"
    >
      {copied ? <Check size={16} strokeWidth={1.5} /> : <Copy size={16} strokeWidth={1.5} />}
      <span>{copied ? "Copiado" : "Copiar"}</span>
    </button>
  );
}

export function ChatThread({ messages, loading, onFollowUp }) {
  return (
    <div className="chat-stream" role="log" aria-live="polite">
      {messages.map((msg) => {
        const isUser = msg.role === "user";
        const isError = msg.role === "error";
        const RoleIcon = isUser ? User : isError ? TriangleAlert : BookOpen;
        const roleLabel = isUser ? "Jogador" : isError ? "Erro HTTP" : "GPTibia";

        return (
          <article
            key={msg.id}
            className={`msg-card ${
              isUser ? "is-user" : isError ? "is-error" : "is-assistant"
            }`}
          >
            <div className="msg-header">
              <div className="msg-author">
                <span className="msg-icon-box">
                  <RoleIcon size={16} strokeWidth={1.5} />
                </span>
                <span className="msg-role">{roleLabel}</span>
              </div>
              <div className="msg-meta-right">
                <span className="msg-meta-text">{msg.meta}</span>
                {!isUser && !isError && <CopyButton text={msg.content} />}
              </div>
            </div>

            {isUser ? (
              <p className="user-text">{msg.content}</p>
            ) : (
              <div className="markdown-prose">
                <ReactMarkdown remarkPlugins={[remarkGfm]}>{msg.content}</ReactMarkdown>
              </div>
            )}

            {msg.followUp && !loading && (
              <button
                type="button"
                className="followup-btn"
                onClick={() => onFollowUp(msg.followUp.prompt)}
              >
                <CornerDownRight size={16} strokeWidth={1.5} />
                <span>{msg.followUp.label}</span>
              </button>
            )}
          </article>
        );
      })}

      {loading && (
        <article className="msg-card is-assistant is-pending">
          <div className="msg-header">
            <div className="msg-author">
              <span className="msg-icon-box">
                <BookOpen size={16} strokeWidth={1.5} />
              </span>
              <span className="msg-role">GPTibia</span>
            </div>
            <span className="msg-meta-text">Consultando fontes</span>
          </div>
          <div className="loading-line">
            Verificando Supabase RAG, TibiaWiki API e TibiaData
          </div>
        </article>
      )}
    </div>
  );
}
