# 🗡️ GPTibia — Agente Inteligente de Suporte e Estratégia para Tibia

> **Disciplina:** Desenvolvimento de Agentes de IA (DAIA)  
> **Plataforma:** n8n + Telegram Bot + Web App (Webhook) + Supabase (`pgvector` & Edge Functions)
> **Integrantes:** Grupo de DAIA  

---

## 📌 1. Visão Geral do Projeto

O **GPTibia** é um agente inteligente autônomo projetado para atuar como o **oráculo e assistente em tempo real** de jogadores de Tibia. 

Durante o jogo, os jogadores precisam consultar constantemente dezenas de páginas da Wiki para checar fraquezas elementais de monstros, passos complexos de quests, localizações de NPCs, fórmulas de dano ou verificar se bosses e jogadores adversários estão ativos. 

O **GPTibia** resolve esse problema centralizando fontes verificáveis em uma interface conversacional unificada via **Telegram** e **Aplicação Web (Webhook HTTP)**, combinando **inteligência generativa (LLMs)**, **recuperação de informação em documentos reais (RAG)**, **banco de dados estruturado da Wiki** e **APIs comunitárias em tempo real**.

---

## 🏗️ 2. Arquitetura do Agente

O projeto é orquestrado através do **n8n**, utilizando a arquitetura de **AI Agent (ReAct / LangChain)** acessível por **Telegram** e por **Webhook HTTP** (`POST /webhook/gptibia-chat`), consumido por uma **Aplicação Web** dedicada ([`web/`](web/)) e conectado a múltiplas ferramentas (*tools*):

```mermaid
flowchart TD
    UserTG([👤 Jogador no Telegram]) <--> TG[🤖 Telegram Trigger / Send]
    UserWeb([🌐 Aplicação Web gptibia/web]) <--> WH[🔌 Webhook HTTP POST /gptibia-chat]
    TG <--> Agent[🧠 n8n AI Agent - GPTibia]
    WH <--> Agent

    subgraph Memoria e Contexto
        Agent <--> Mem[💾 Window Buffer Memory por Sessão]
    end

    subgraph Ferramentas do Agente - Tools
        Agent <--> ToolRAG[📚 Supabase pgvector RAG\n2.611 docs / 2.626 chunks]
        Agent <--> ToolWiki[🗄️ Supabase Edge Function tibiawiki-api\nDomain Tools + SQL Read-Only]
        Agent <--> ToolLive[📡 TibiaData API v4\nStatus de Chars e Mundos em Tempo Real]
    end
```

---

## ⚡ 3. Principais Funcionalidades e Integrações

### 📖 1. Tibia Knowledge: RAG Persistente no Supabase (`pgvector`)
* O catálogo inicial de PDFs (`base_conhecimento_gptibia.json`) foi mantido apenas como registro histórico após auditoria de links.
* [`scripts/export_rag_knowledge.py`](scripts/export_rag_knowledge.py) transforma o snapshot real do TibiaWiki-SQL em um corpus semântico com proveniência e metadados (**2.611 documentos**: 1.976 criaturas, 368 quests, 195 spells e 72 imbuements).
* O workflow [`gptibia_ingestion_workflow.json`](gptibia_ingestion_workflow.json) e o script [`scripts/ingest_supabase_knowledge.py`](scripts/ingest_supabase_knowledge.py) enviam os **2.626 chunks** com embeddings `text-embedding-3-small` para a tabela `public.documents` no **Supabase (`pgvector`)**, consultada pelo agente via função `match_documents`.
* O RAG oferece contexto e descoberta semântica; os dados numéricos e relações exatas vêm das Domain Tools e do PostgreSQL.

### 🗄️ 2. Base Estruturada TibiaWiki em Nuvem ([tibiawiki-sql](https://github.com/Galarzaa90/tibiawiki-sql) → Supabase)
* As 15 tabelas essenciais do snapshot `tibiawikisql 9.0.0` (2.115 criaturas, 19.399 drops, 9.627 itens, 1.231 NPCs, 368 quests, 195 spells e 72 imbuements) e a view semântica `item_details` foram migradas para o schema `tibiawiki` no **Supabase**.
* A Edge Function [`supabase/functions/tibiawiki-api/index.ts`](supabase/functions/tibiawiki-api/index.ts) expõe 24/7 por HTTPS autenticado os endpoints `/v1/quest`, `/v1/creature`, `/v1/item`, `/v1/query` (read-only) e `/health`.
* O servidor Python local ([`scripts/tibiawiki_http_api.py`](scripts/tibiawiki_http_api.py)) continua mantido para execução offline/desenvolvimento.

### 🔌 3. Comunicação por Webhook HTTP e Aplicação Web Consumidora (EA2 / EA3)
* **Workflow Unificado no n8n ([`gptibia_unified_workflow.json`](gptibia_unified_workflow.json)):** reúne os dois canais de entrada (`Telegram Trigger` + `Webhook POST /webhook/gptibia-chat`) em um único `AI Agent (GPTibia)` com `Chat Memory` isolada por sessão (`tg-<chatId>` no Telegram e `sessionId` no Webhook), validação de entrada (`HTTP 400`), roteamento automático de saída e CORS habilitado.
* **Aplicação Web ([`web/`](web/)):** interface em **React 19 + TypeScript + Tailwind CSS v4 + shadcn/ui** (`cmdk` `Ctrl+K`, `sonner`, `motion`, `lucide-react`, `react-markdown`, `remark-gfm`) projetada segundo o método *unslop* ([Damir Sokolovsky `@heydamir`](https://github.com/heydamir/unslop), CC BY 4.0) com paleta Warm Obsidian/Bronze, tipografia *Space Grotesk + Plus Jakarta Sans + JetBrains Mono*, logotipo vetorial próprio (`favicon.svg`), arte editorial em `web/public/codex-hero.webp`, seletor de Vocação/Level do personagem, textos orientados ao jogador (Quests, Bestiário, Armas & Imbuements e Servidores ao Vivo) e painel técnico opcional (`Sobre & API`) com contrato HTTP e telemetria `/health`.
* Documentação completa das rotas e payloads em [`docs/API_WEBHOOK.md`](docs/API_WEBHOOK.md).

### 📡 4. Integração com a API em Tempo Real ([TibiaData API v4](https://tibiadata.com/))
* **Verificação de Personagens (`tibia_character_lookup`):** nível atual, vocação, mundo, guilda, status online/offline e mortes recentes.
* **Status do Mundo (`tibia_world_status`):** jogadores online, tipo de PvP, localização e proteção BattlEye.

---

## 📋 4. Alinhamento com as Atividades da Disciplina DAIA

| Etapa / Atividade | Descrição no Projeto GPTibia |
| :--- | :--- |
| **Atividade 11/08 (EA1 — System Message)** | [`comportamento_agente.md`](comportamento_agente.md): persona, foco estrito no domínio Tibia, política anti-cheat e governança factual entre ferramentas e LLM. |
| **Atividade 18/08 (Casos de Teste CT01–CT11)** | [`testes_comunicacao.md`](testes_comunicacao.md): validação iterativa v1 → v2 no n8n e validação ponta a ponta via Webhook HTTP (`CT01`–`CT11`). |
| **Atividade 25/08 (Base Documental)** | [`base_conhecimento_gptibia.json`](base_conhecimento_gptibia.json) preservada como histórico e substituída pelo corpus real de 2.611 documentos derivados do `tibiawiki-sql`. |
| **EA2 (RAG + Webhooks HTTP)** | Base vetorial completa no Supabase (`pgvector`), workflow de ingestão, serviço Webhook HTTP no n8n e contrato documentado em [`docs/API_WEBHOOK.md`](docs/API_WEBHOOK.md). |
| **EA3 (Projeto Final Completo)** | Consolidação em nuvem 24/7: workflow unificado Telegram + Webhook HTTP (`gptibia_unified_workflow.json`), Aplicação Web (`web/`), Supabase RAG + Edge Function `tibiawiki-api` e TibiaData v4. |

---

## 🛠️ 5. Tecnologias Utilizadas

* **Orquestração de Agentes:** [n8n](https://n8n.io/) `1.98.1` (`@n8n/n8n-nodes-langchain`)
* **Modelos de Linguagem e Embeddings:** OpenAI (`chat-latest` + `text-embedding-3-small`)
* **Vector Store & Base Estruturada em Nuvem:** Supabase (PostgreSQL 17, `pgvector` 1536d, `pg_trgm`, `fuzzystrmatch` e Edge Functions Deno)
* **Canais Consumidores:** Telegram Bot API & Aplicação Web React + TypeScript + Tailwind CSS + shadcn/ui (`web/`)
* **API de Dados Dinâmicos:** [TibiaData API v4](https://docs.tibiadata.com/)
* **Snapshot Local & Testes:** [tibiawiki-sql](https://github.com/Galarzaa90/tibiawiki-sql) 9.0.0 (SQLite) + `unittest`

### Execução e Configuração

```bash
# 1. Rodar testes unitários locais
python3 -m unittest discover -s tests -v

# 2. Gerar snapshot local SQLite + corpus JSON (opcional para uso offline/atualização)
./scripts/update_tibiawiki_db.sh

# 3. Injetar URL da API (Supabase Edge Function ou túnel local) no workflow unificado
./scripts/configure_n8n_http_workflow.py \
  --api-url https://laqjrfeigqoxpycuyhvn.supabase.co/functions/v1/tibiawiki-api

# 4. Rodar a aplicação web React + TypeScript + Tailwind localmente
npm --prefix web install
npm --prefix web run typecheck
npm --prefix web run dev
```

Consulte [`docs/ARQUITETURA_DADOS.md`](docs/ARQUITETURA_DADOS.md) e [`docs/API_WEBHOOK.md`](docs/API_WEBHOOK.md) para detalhes técnicos completos.

---

## 💬 6. Exemplos de Interação com o GPTibia

```text
Usuário: Qual o ataque, defesa e peso da Magic Sword?
GPTibia: A Magic Sword possui 48 de ataque, 35 de defesa com modificador +3 e pesa 42 oz.
Como contexto, é uma sword de uma mão, requer level 80 e aceita dois imbuements.
Fonte consultada: TibiaWiki-SQL.
```

```text
Usuário: Qual a fraqueza elemental do Demon e que set de Knight você recomenda pra caçar em Goroma?
GPTibia: O Demon possui fraqueza principal a dano de Gelo (Ice - 112%) e Sagrado (Holy - 112%), sendo imune a Fogo e resistente a Energia (80%) e Terra (80%).
Para Knight em Goroma, recomendo utilizar uma arma imbuída com Ice (Frost), Fire Protection no escudo/armadura (como Prismatic Armor ou Falcon Plate com Imbuement de Proteção a Fogo) para mitigar as Great Fireballs dos Demons, e Garlic Necklace caso haja muitos Fire Devils por perto.
```

```text
Usuário: O jogador "Bobeek" está online agora?
GPTibia: [Consulta a TibiaData API]
Sim! O personagem Bobeek (Elder Druid, Level 2400+) está online no momento no servidor Gentebra.
```
