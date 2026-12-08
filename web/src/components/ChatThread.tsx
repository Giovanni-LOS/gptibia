import { useState } from "react";
import { motion } from "motion/react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { toast } from "sonner";
import { AlertCircle, ArrowRight, Check, Copy } from "lucide-react";
import type { ChatMessage } from "@/types/chat";
import { GPTibiaLogo } from "@/components/GPTibiaLogo";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

interface ChatThreadProps {
  messages: ChatMessage[];
  loading: boolean;
  onFollowUp: (prompt: string) => void;
}

export function ChatThread({ messages, loading, onFollowUp }: ChatThreadProps) {
  const [copiedId, setCopiedId] = useState<string | null>(null);

  async function handleCopy(msg: ChatMessage) {
    try {
      await navigator.clipboard.writeText(msg.content);
      setCopiedId(msg.id);
      toast.success("Resposta copiada para a área de transferência");
      setTimeout(() => setCopiedId((prev) => (prev === msg.id ? null : prev)), 1500);
    } catch {
      toast.error("Não foi possível acessar a área de transferência");
    }
  }

  return (
    <div className="mx-auto w-full max-w-[760px] space-y-6 px-4 py-6 sm:px-6">
      {messages.map((msg) => {
        if (msg.role === "user") {
          return (
            <motion.div
              key={msg.id}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.16, ease: "easeOut" }}
              className="flex justify-end"
            >
              <div className="max-w-[85%] rounded-2xl border border-border-strong bg-card px-4 py-3">
                <div className="mb-1 flex flex-wrap items-center justify-end gap-2">
                  {msg.contextApplied && (
                    <Badge variant="accent">{msg.contextApplied}</Badge>
                  )}
                  <span className="font-mono text-[11px] text-muted tabular-nums">
                    {msg.meta}
                  </span>
                </div>
                <p className="text-sm text-foreground whitespace-pre-wrap">{msg.content}</p>
              </div>
            </motion.div>
          );
        }

        if (msg.role === "error") {
          return (
            <motion.div
              key={msg.id}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.16, ease: "easeOut" }}
              className="flex items-start gap-3 rounded-xl border border-[rgba(229,72,77,0.32)] bg-[rgba(229,72,77,0.08)] p-4 text-sm text-foreground"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-danger" strokeWidth={1.5} />
              <div className="space-y-1">
                <p className="font-medium text-danger">{msg.meta}</p>
                <p className="text-xs text-muted-foreground">{msg.content}</p>
              </div>
            </motion.div>
          );
        }

        const isCopied = copiedId === msg.id;

        return (
          <motion.article
            key={msg.id}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.18, ease: "easeOut" }}
            className="space-y-3"
          >
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <GPTibiaLogo markOnly compact />
                <span className="font-display text-sm font-semibold text-foreground">GPTibia</span>
                <span className="font-mono text-[11px] text-muted tabular-nums">{msg.meta}</span>
              </div>

              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => handleCopy(msg)}
                className="h-7 px-2 text-xs text-muted-foreground"
              >
                {isCopied ? (
                  <>
                    <Check className="h-4 w-4 text-success" strokeWidth={1.5} />
                    <span>Copiado</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-4 w-4" strokeWidth={1.5} />
                    <span>Copiar</span>
                  </>
                )}
              </Button>
            </div>

            <div className="rounded-2xl border border-border bg-surface px-5 py-4">
              <div className="markdown-body">
                <ReactMarkdown remarkPlugins={[remarkGfm]}>{msg.content}</ReactMarkdown>
              </div>

              {msg.followUp && (
                <div className="mt-4 border-t border-border pt-3">
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    onClick={() => msg.followUp && onFollowUp(msg.followUp.prompt)}
                  >
                    <span>{msg.followUp.label}</span>
                    <ArrowRight className="h-4 w-4 text-accent" strokeWidth={1.5} />
                  </Button>
                </div>
              )}
            </div>
          </motion.article>
        );
      })}

      {loading && (
        <div className="flex items-center gap-3 rounded-xl border border-border bg-surface px-4 py-3 text-xs text-muted-foreground">
          <span className="h-2 w-2 rounded-full bg-accent animate-pulse" aria-hidden="true" />
          <span>Consultando bestiário, equipamentos e dados da partida</span>
        </div>
      )}
    </div>
  );
}
