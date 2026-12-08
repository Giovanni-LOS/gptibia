# Arquitetura de Dados do GPTibia

## Responsabilidade de cada fonte

| Fonte | Uso | Atualização | Estado |
| --- | --- | --- | --- |
| TibiaData v4 | Personagens, mortes, status de mundos e guildas | Consulta em tempo real | Integrado |
| TibiaWiki-SQL (Supabase + Edge Function) | Itens, criaturas, loot, NPCs, spells, imbuements e metadados de quests | Snapshot carregado no schema `tibiawiki` | Em produção 24/7 |
| Tibia Knowledge RAG (Supabase pgvector) | Busca semântica em quests, criaturas, spells e imbuements (`2.611` docs / `2.626` chunks) | Ingestão via n8n + `text-embedding-3-small` | Persistido em `public.documents` |

TibiaData e TibiaWiki são serviços comunitários. Dados oficiais devem ser atribuídos à CipSoft apenas quando a fonte for `tibia.com`.

## Geração local do snapshot SQLite

Requisito local:

```bash
pipx install tibiawikisql==9.0.0
# ou via uv:
uvx --python 3.12 --from tibiawikisql==9.0.0 tibiawikisql --help
```

Gerar ou atualizar o snapshot local (`data/tibiawiki.db` e `data/rag_knowledge.json`):

```bash
./scripts/update_tibiawiki_db.sh
```

O processo usa arquivos temporários. `data/tibiawiki.db` e `data/rag_knowledge.json` só são publicados depois que o gerador termina, o `PRAGMA quick_check` retorna `ok`, todas as tabelas essenciais possuem dados e o corpus RAG é exportado.

Antes da validação, `scripts/create_tibiawiki_views.py` recria a view `item_details`. Ela não duplica dados e oferece uma interface estável para o agente, mesmo que os atributos continuem normalizados em `item_attribute`.

O banco e o log de parsing são artefatos locais e não são versionados.

## Limites conhecidos

* A geração não garante cobertura perfeita. Consulte `data/parsing-errors.log` após cada atualização.
* A tabela `quest` não possui o walkthrough completo da página.
* Consulte criaturas pelo campo único `title`, e não apenas por `name`. Por exemplo, `name = 'Demon'` também corresponde a `Demon (Goblin)`.
* O esquema original separa os dados de itens: peso, classe e preço ficam em `item`; ataque, defesa, armor e requisitos ficam em `item_attribute`. Use a view `item_details` para consultas comuns.
* Chances de loot vêm de estatísticas comunitárias e não devem ser apresentadas como garantia de drop.
* O modelo deve citar que não encontrou dados quando uma consulta retornar vazia; não deve completar a resposta com memória própria.

## Arquitetura em Produção 24/7 (Supabase + Edge Function + n8n)

Para eliminar a dependência de túneis efêmeros (`trycloudflare.com`) e da memória volátil do `Simple Vector Store` durante a avaliação do projeto:

1. **Base Vetorial Persistente no Supabase (`public.documents`):**
   * Tabela `public.documents` com `extensions.vector(1536)`, índices GIN (`metadata`) e HNSW (`embedding vector_cosine_ops`), e RPC `public.match_documents` restrita ao `service_role`.
   * Todos os **2.611 documentos (2.626 chunks)** de `data/rag_knowledge.json` foram ingeridos via webhook do workflow `GPTibia - Supabase Knowledge Ingestion` (`sHZ7T4hDz2x06VHt`), utilizando o script [`scripts/ingest_supabase_knowledge.py`](../scripts/ingest_supabase_knowledge.py).
2. **Base Estruturada e Domain Tools no Supabase (`schema tibiawiki` + Edge Function `tibiawiki-api`):**
   * As 15 tabelas principais do `tibiawiki-sql` (`database_info`, `quest`, `quest_danger`, `quest_reward`, `creature`, `creature_ability`, `creature_drop`, `item`, `item_attribute`, `npc`, `npc_offer_buy`, `npc_offer_sell`, `spell`, `imbuement`, `imbuement_material`) e a view `tibiawiki.item_details` residem no PostgreSQL do Supabase com RLS habilitado exclusivamente para `service_role`.
   * A Edge Function [`supabase/functions/tibiawiki-api/index.ts`](../supabase/functions/tibiawiki-api/index.ts) expõe em `https://laqjrfeigqoxpycuyhvn.supabase.co/functions/v1/tibiawiki-api`:
     * `GET /health` (público: status e contagens das tabelas e RAG).
     * `POST /v1/quest`, `POST /v1/creature`, `POST /v1/item` (Bearer token obrigatório; resolução exata, parcial e fuzzy com `pg_trgm` + `levenshtein`).
     * `POST /v1/query` (Bearer token obrigatório; `SELECT` único somente leitura via função `STABLE`, bloqueio de tabelas sensíveis, limite de 20 linhas e `statement_timeout = 2000ms`).
   * A autenticação das rotas `/v1/*` compara o SHA-256 do Bearer token contra `tibiawiki.api_tokens` — nenhum token em texto claro fica gravado no banco ou no Git.

## Execução Local Alternativa (API Python / Túnel)

O servidor Python local ([`scripts/tibiawiki_http_api.py`](../scripts/tibiawiki_http_api.py)) continua mantido e testado para desenvolvimento offline ou demonstrações locais:

```bash
./scripts/start_tibiawiki_http_api.sh
./scripts/start_tibiawiki_http_tunnel.sh
./scripts/configure_n8n_http_workflow.py --api-url https://SEU-TUNEL.trycloudflare.com
./scripts/configure_n8n_http_workflow.py \
  --api-url https://SEU-TUNEL.trycloudflare.com \
  --template gptibia_webhook_workflow.json \
  --output gptibia_webhook_workflow.local.json
```

Para apontar os templates versionados para a Edge Function do Supabase:

```bash
./scripts/configure_n8n_http_workflow.py \
  --api-url https://laqjrfeigqoxpycuyhvn.supabase.co/functions/v1/tibiawiki-api
./scripts/configure_n8n_http_workflow.py \
  --api-url https://laqjrfeigqoxpycuyhvn.supabase.co/functions/v1/tibiawiki-api \
  --template gptibia_webhook_workflow.json \
  --output gptibia_webhook_workflow.local.json
```

Os arquivos `.runtime/` e `*.local.json` contêm segredos operacionais e são ignorados pelo Git.

## Compatibilidade MCP SSE

O código-fonte oficial da tag `n8n@1.98.1` confirma que o `MCP Client Tool` versão 1 instancia apenas `SSEClientTransport`, sem suporte a Streamable HTTP. Uma variante legada permanece em [`mcp/tibiawiki_sse_server.mjs`](../mcp/tibiawiki_sse_server.mjs) e [`gptibia_telegram_workflow_mcp_sse.json`](../gptibia_telegram_workflow_mcp_sse.json) apenas para redes que suportem SSE persistente.

## Regras para o agente

1. Usar TibiaData para informações que mudam em tempo real.
2. Usar as Domain Tools (`quest`, `creature`, `item`) na Edge Function para fatos estruturados, perigos, recompensas, atributos e drops; usar `tibiawiki_sql_query` apenas como fallback analítico.
3. Usar o Tibia Knowledge (Supabase RAG) para busca semântica, contexto e explicações; nunca como substituto de filtros ou cálculos SQL.
4. Combinar SQL/Domain Tools e RAG quando a pergunta misturar fatos exatos com estratégia ou contexto.
5. Nunca tratar o resultado de uma tool como infalível; respostas vazias ou indisponibilidade de API externa devem ser informadas com transparência.
6. Não executar comandos de escrita, DDL ou múltiplas instruções SQL.
