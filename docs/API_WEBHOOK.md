# 🌐 Documentação da API Webhook & Integrações HTTP — GPTibia (EA2 / EA3)

Este documento descreve as rotas HTTP, formatos de entrada/saída, persistência vetorial (RAG) e consumo externo do agente **GPTibia**.

---

## 1. Serviço Principal do Agente (n8n Webhook)

* **Workflow no n8n:** `GPTibia - Agente Unificado (Telegram + Webhook + Supabase RAG)` (`ID: AbSeHbMVcVZNaaCg`)
* **Arquivo versionado:** [`workflows/gptibia_unified_workflow.json`](../workflows/gptibia_unified_workflow.json)
* **Endpoint de Produção:** `POST https://n8n.incluc0de.com.br/webhook/gptibia-chat`
* **CORS:** Habilitado (`OPTIONS` retorna `204`; respostas `200`/`400` incluem `Access-Control-Allow-Origin: *`)

### 1.1. Dados de Entrada (`Request JSON`)

| Campo | Tipo | Obrigatório | Sinônimos Aceitos | Descrição |
| :--- | :--- | :---: | :--- | :--- |
| `message` | `string` | Sim | `question`, `prompt`, `query`, `text` | Pergunta ou comando enviado ao GPTibia. |
| `sessionId` | `string` | Não | `session_id`, `chatId` | Identificador da conversa para memória contextual (`Window Buffer Memory`, padrão `"web-default"`). |

#### Exemplo de requisição (`curl`):

```bash
curl -X POST https://n8n.incluc0de.com.br/webhook/gptibia-chat \
  -H "Content-Type: application/json" \
  -d '{
    "message": "Os demons da Annihilator são diferentes e quais são as recompensas da quest?",
    "sessionId": "demo-ea2-01"
  }'
```

#### Exemplo de consumo em JavaScript (`fetch` na aplicação web):

```js
const response = await fetch("https://n8n.incluc0de.com.br/webhook/gptibia-chat", {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({
    message: "Qual o ataque, defesa e peso da Magic Sword?",
    sessionId: "web-session-01"
  })
});
const data = await response.json();
console.log(data.reply);
```

### 1.2. Respostas (`Response JSON`)

#### Sucesso (`HTTP 200 OK`)

```json
{
  "ok": true,
  "agent": "GPTibia",
  "sessionId": "demo-ea2-01",
  "question": "Os demons da Annihilator são diferentes e quais são as recompensas da quest?",
  "reply": "Sim! Os Demons da The Annihilator Quest são diferentes...",
  "timestamp": "2026-12-08T01:38:12.797Z",
  "sources": {
    "rag": "Supabase pgvector (Tibia Knowledge)",
    "structured": "Supabase TibiaWiki Edge Function",
    "realtime": "TibiaData API v4"
  }
}
```

#### Erro de Validação (`HTTP 400 Bad Request`)

Retornado quando `message` está ausente ou vazio:

```json
{
  "ok": false,
  "error": "Campo 'message' é obrigatório no JSON de entrada.",
  "example": {
    "message": "Qual a fraqueza elemental do Demon?",
    "sessionId": "sessao-demo"
  }
}
```

---

## 2. Pipeline de Ingestão RAG (n8n → Supabase pgvector)

* **Workflow no n8n:** `GPTibia - Supabase Knowledge Ingestion` (`ID: sHZ7T4hDz2x06VHt`)
* **Arquivo versionado:** [`workflows/gptibia_ingestion_workflow.json`](../workflows/gptibia_ingestion_workflow.json)
* **Endpoint:** `POST https://n8n.incluc0de.com.br/webhook/gptibia-knowledge-ingest-7d8f4a21`
* **Script de envio em lotes:** [`scripts/ingest_supabase_knowledge.py`](../scripts/ingest_supabase_knowledge.py)
* **Armazenamento Vetorial:** Supabase PostgreSQL (`public.documents`, `extensions.vector(1536)` com índice HNSW + GIN e função `public.match_documents`).
* **Cobertura atual no Supabase:** **2.611 documentos únicos / 2.626 chunks** com embeddings `text-embedding-3-small`:
  * `creature`: 1.976 documentos (1.982 chunks)
  * `quest`: 368 documentos (377 chunks)
  * `spell`: 195 documentos (195 chunks)
  * `imbuement`: 72 documentos (72 chunks)

### Payload de ingestão (`POST`):

```json
{
  "chunks": [
    {
      "text": "Tipo: quest.\nNome: The Annihilator Quest...",
      "metadata": {
        "source": "tibiawiki-sql",
        "entity_type": "quest",
        "article_id": 2520,
        "title": "The Annihilator Quest",
        "document_id": "quest:2520",
        "chunk": 1,
        "chunk_count": 1
      }
    }
  ]
}
```

---

## 3. API Estruturada da TibiaWiki (Supabase Edge Function)

Para garantir operação 24/7 em nuvem sem depender de túneis efêmeros locais, as 15 tabelas estruturadas e a view `item_details` do `tibiawiki-sql` foram migradas para o schema `tibiawiki` no Supabase e servidas pela Edge Function [`supabase/functions/tibiawiki-api/index.ts`](../supabase/functions/tibiawiki-api/index.ts):

* **Base URL:** `https://laqjrfeigqoxpycuyhvn.supabase.co/functions/v1/tibiawiki-api`
* **Autenticação:** `Authorization: Bearer <token>` obrigatório em `/v1/*` (validado via hash SHA-256 em `tibiawiki.api_tokens`).

| Método & Rota | Autenticação | Função |
| :--- | :---: | :--- |
| `GET /health` | Pública | Retorna status e contagens das tabelas + RAG (`rag_documents`, `rag_chunks`). |
| `POST /v1/quest` | Bearer Token | Busca quest (resolução exata/parcial/fuzzy) com `dangers` e `rewards`. |
| `POST /v1/creature` | Bearer Token | Perfil completo da criatura, modificadores elementais, `top_drops` e quests. |
| `POST /v1/item` | Bearer Token | Atributos consolidados via `item_details`, preços de NPCs e quests de origem. |
| `POST /v1/query` | Bearer Token | Fallback read-only (`SELECT` único, máximo 20 linhas, timeout 2s). |

---

## 4. Aplicações Consumidoras Conectadas

1. **Bot do Telegram (`AbSeHbMVcVZNaaCg`):** recebe mensagens no Telegram pelo mesmo workflow unificado, normaliza `sessionId = tg-<chatId>`, consulta as tools/RAG do Supabase e responde via `Telegram - Send Message`.
2. **Aplicação Web GPTibia ([`web/`](../web/)):** interface web responsiva que consome diretamente `POST https://n8n.incluc0de.com.br/webhook/gptibia-chat`, mantém `sessionId` no navegador, renderiza tabelas/Markdown e disponibiliza atalhos para os casos de uso `CT01`–`CT10` e inspetor do contrato HTTP.
