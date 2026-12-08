# GPTibia

**Assistente inteligente e companheiro tático para Tibia**, construído com n8n, OpenAI, Supabase (`pgvector` + PostgreSQL Edge Functions), TibiaData API v4, Telegram Bot e aplicação web em React + TypeScript + Tailwind CSS + shadcn/ui.

> Projeto desenvolvido para a disciplina **Desenvolvimento de Agentes de Inteligência Artificial (DAIA)** — **IFB (Instituto Federal de Brasília)**.

* [Guia Rápido de Avaliação (Professor)](#-guia-rápido-de-avaliação)
* [Arquitetura do Sistema](#-arquitetura-do-sistema)
* [Estrutura do Repositório](#-estrutura-do-repositório)
* [Tecnologias Utilizadas](#️-tecnologias-utilizadas)
* [Como Executar Localmente](#-como-executar-localmente)
* [Como Publicar o Site no GitHub Pages](#-como-publicar-o-site-no-github-pages)
* [Histórico de Evolução e Créditos](#-histórico-e-créditos)

---

## 🎯 O que o agente resolve

Um jogador de Tibia precisa cruzar rapidamente **três fontes distintas** antes ou durante uma hunt ou quest:
1. **Guias e contexto tático** (estratégias, lore, perigos e mecânicas) — respondidos via **RAG (`Supabase pgvector`)** sobre **2.611 documentos únicos** (`2.626 chunks`).
2. **Fatos exatos e numéricos** (HP, fraquezas elementais %, atributos de itens, drops, recompensas de quests) — consultados em **PostgreSQL (`tibiawiki-sql`)** por meio da **Edge Function [`tibiawiki-api`](supabase/functions/tibiawiki-api/index.ts)** com resolução por prefixo e tolerância a erros de digitação.
3. **Dados em tempo real** (servidores online agora, tipo de PvP, personagens, nível, guilda e mortes recentes) — consultados ao vivo na **TibiaData API v4**.

Todo o fluxo garante **fidelidade factual**: fatos numéricos, monstros, itens e status ao vivo vêm obrigatoriamente das ferramentas conectadas (nunca de memória estatística do LLM), enquanto perguntas fora do universo de Tibia são recusadas educadamente.

---

## 🧑‍🏫 Guia Rápido de Avaliação

| Entrega / Componente | O que verificar | Onde acessar |
| :--- | :--- | :--- |
| **EA1 — Especificação e Casos de Teste** | Persona, regras anti-alucinação, System Message e matriz `CT01`–`CT11` | [`docs/specs/comportamento_agente.md`](docs/specs/comportamento_agente.md) · [`docs/specs/testes_comunicacao.md`](docs/specs/testes_comunicacao.md) |
| **EA2 — Webhook HTTP & RAG** | Endpoint público `POST`, validação `HTTP 400`, memória por `sessionId` e base `pgvector` | [`docs/API_WEBHOOK.md`](docs/API_WEBHOOK.md) · [`workflows/gptibia_ingestion_workflow.json`](workflows/gptibia_ingestion_workflow.json) |
| **EA3 — Sistema Completo (Web + Telegram + Cloud)** | Workflow unificado, Edge Function 24/7 no Supabase e interface Web consumidora | [`workflows/gptibia_unified_workflow.json`](workflows/gptibia_unified_workflow.json) · [`web/`](web/) · [`supabase/functions/tibiawiki-api/index.ts`](supabase/functions/tibiawiki-api/index.ts) |
| **Health Check em Nuvem (Ao Vivo)** | Contagens reais de criaturas, itens, quests e chunks RAG no Supabase | [`.../functions/v1/tibiawiki-api/health`](https://laqjrfeigqoxpycuyhvn.supabase.co/functions/v1/tibiawiki-api/health) |

### Testando a API HTTP do Agente diretamente (`curl`)

```bash
curl -X POST https://n8n.incluc0de.com.br/webhook/gptibia-chat \
  -H "Content-Type: application/json" \
  -d '{
    "message": "Qual o ataque, defesa e peso da Magic Sword?",
    "sessionId": "avaliacao-professor-01"
  }'
```

* Enviar `message` vazio retorna **`HTTP 400`** com `{"ok":false,"error":"Campo 'message' é obrigatório no JSON de entrada."}`.
* Reutilizar o mesmo `sessionId` preserva o histórico conversacional entre turnos (`CT06`).

---

## 🏛️ Arquitetura do Sistema

```text
  [ Jogador na App Web (React/TS) ]          [ Jogador no Telegram Bot ]
                  │                                       │
                  ▼                                       ▼
   POST /webhook/gptibia-chat                    [ Telegram Trigger ]
                  │                                       │
                  └──────► [ Normalização + Memória ] ◄───┘
                                       │
                                       ▼
                           [ AI Agent (GPTibia / OpenAI) ]
                             ├── 1. Tibia Knowledge RAG (Supabase pgvector · 2.611 docs)
                             ├── 2. TibiaWiki Quest Overview (Edge Function REST)
                             ├── 3. TibiaWiki Creature Profile (Edge Function REST)
                             ├── 4. TibiaWiki Item Details (Edge Function REST)
                             ├── 5. TibiaWiki SQL Query Fallback (Edge Function REST)
                             ├── 6. TibiaData Character Lookup (API v4 ao vivo)
                             └── 7. TibiaData World Status (API v4 ao vivo)
```

Mais detalhes sobre as tabelas, RPCs, segurança (`SHA-256`, SQLite/Postgres read-only) e rotas HTTP em [`docs/ARQUITETURA_DADOS.md`](docs/ARQUITETURA_DADOS.md) e [`docs/API_WEBHOOK.md`](docs/API_WEBHOOK.md).

---

## 📁 Estrutura do Repositório

```text
gptibia/
├── .github/
│   └── workflows/
│       └── pages.yml                       # Pipeline CI/CD de deploy automático no GitHub Pages
├── docs/                                   # Documentação técnica, contratos, especificações e histórico
│   ├── API_WEBHOOK.md                      # Contratos de entrada/saída, CORS e rotas do Webhook HTTP
│   ├── ARQUITETURA_DADOS.md                # Arquitetura híbrida (RAG + SQL + TibiaData) e segurança
│   ├── archive/
│   │   └── base_conhecimento_gptibia.json  # Registro histórico inicial da atividade de 25/08
│   └── specs/
│       ├── comportamento_agente.md         # Especificação do agente e regras de domínio (EA1)
│       └── testes_comunicacao.md           # Matriz de validação CT01–CT11
├── infra/                                  # Infraestrutura local alternativa (Docker / servidor MCP legado)
│   ├── compose.tibiawiki-mcp.yml
│   └── mcp/
│       ├── package.json
│       └── tibiawiki_sse_server.mjs
├── scripts/                                # Scripts Python e Shell (snapshot, ingestão RAG, API local)
│   ├── configure_n8n_http_workflow.py
│   ├── create_tibiawiki_views.py
│   ├── export_rag_knowledge.py
│   ├── ingest_supabase_knowledge.py
│   ├── start_tibiawiki_http_api.sh
│   ├── tibiawiki_http_api.py
│   ├── update_tibiawiki_db.sh
│   └── validate_tibiawiki_db.py
├── supabase/                               # Backend serverless em nuvem (Deno Edge Function)
│   └── functions/
│       └── tibiawiki-api/
│           └── index.ts
├── tests/                                  # Suíte de testes unitários automatizados (unittest)
│   ├── test_export_rag_knowledge.py
│   ├── test_ingest_and_workflows.py
│   ├── test_tibiawiki_http_api.py
│   └── test_tibiawiki_views.py
├── web/                                    # Aplicação Web consumidora (React 19 + TS + Tailwind + shadcn/ui)
│   ├── public/
│   │   ├── codex-hero.webp
│   │   └── favicon.svg
│   ├── src/
│   │   ├── components/                     # CommandPalette (Ctrl+K), Sidebar, CodexStage, ChatThread, UI
│   │   ├── data/                           # Presets e categorias voltadas ao jogador
│   │   ├── lib/
│   │   ├── types/
│   │   ├── App.tsx
│   │   └── main.tsx
│   ├── index.html
│   ├── package.json
│   ├── tsconfig.json
│   ├── vercel.json
│   └── vite.config.ts
├── workflows/                              # Fluxos exportados do n8n (versionados sem segredos)
│   ├── gptibia_ingestion_workflow.json     # Carga RAG para o Supabase pgvector
│   ├── gptibia_unified_workflow.json       # Fluxo principal ativo (Telegram + Webhook + AI Agent)
│   └── legacy/                             # Variantes anteriores preservadas para rastreabilidade
│       ├── gptibia_n8n_workflow.json
│       └── gptibia_telegram_workflow_mcp_sse.json
├── DEVLOG.md                               # Diário cronológico de decisões técnicas e evoluções
└── README.md
```

---

## 🛠️ Tecnologias Utilizadas

* **Orquestração & Agente:** [n8n](https://n8n.io/) (`1.98.1`, `@n8n/n8n-nodes-langchain`) + OpenAI (`chat-latest` e `text-embedding-3-small`)
* **Banco Vetorial & API Estruturada:** [Supabase](https://supabase.com/) (PostgreSQL 17, `pgvector`, `pg_trgm`, `fuzzystrmatch` e Edge Functions em Deno)
* **Frontend Web (`web/`):** React 19, TypeScript, Vite, Tailwind CSS v4, componentes shadcn/ui (Radix UI), `cmdk` (`Ctrl+K`), `sonner`, `motion`, `lucide-react`, `react-markdown` e `remark-gfm`
* **Dados em Tempo Real & Snapshot Base:** [TibiaData API v4](https://docs.tibiadata.com/) e [tibiawiki-sql](https://github.com/Galarzaa90/tibiawiki-sql) (`9.0.0`)
* **Testes & CI/CD:** Python `unittest` (18 testes automatizados), TypeScript strict check e GitHub Actions

---

## 💻 Como Executar Localmente

### 1. Rodar a Aplicação Web (`web/`)

```bash
npm --prefix web install
npm --prefix web run typecheck
npm --prefix web run dev
```

Abra `http://localhost:5173`. Para gerar a build de produção (`web/dist`), execute `npm --prefix web run build`.

### 2. Executar os Testes Automatizados

```bash
python3 -m unittest discover -s tests -v
```

### 3. Atualizar Snapshot TibiaWiki / Configurar Workflow (Opcional)

```bash
# Gerar snapshot SQLite + corpus RAG local
./scripts/update_tibiawiki_db.sh

# Injetar URL e token local no template unificado (gera arquivo ignorado pelo Git)
./scripts/configure_n8n_http_workflow.py \
  --api-url https://laqjrfeigqoxpycuyhvn.supabase.co/functions/v1/tibiawiki-api
```

---

## 🚀 Como Publicar o Site no GitHub Pages

O repositório já inclui o workflow [`.github/workflows/pages.yml`](.github/workflows/pages.yml) configurado com `base: "./"` em [`web/vite.config.ts`](web/vite.config.ts). Para ativar o site público:

1. Acesse o repositório no GitHub: `https://github.com/Giovanni-LOS/gptibia`.
2. Entre em **Settings** → **Pages** (no menu lateral esquerdo, seção *Code and automation*).
3. Em **Build and deployment** → **Source**, selecione **`GitHub Actions`**.
4. Vá na aba **Actions** do repositório, clique em **`Deploy GPTibia Web to GitHub Pages`** e clique em **Run workflow** (ou faça qualquer push na pasta `web/` na branch `main`).
5. Ao concluir o job verde (~1 min), o link público será exibido na própria tela do workflow e em **Settings → Pages**:
   `https://giovanni-los.github.io/gptibia/`

> **Dica alternativa (Vercel):** caso prefira hospedar pela Vercel, importe o repositório e defina **Root Directory** como `web` — o arquivo [`web/vercel.json`](web/vercel.json) já contém os comandos de build.

---

## 📜 Histórico e Créditos

* Consulte o registro completo de cada etapa de engenharia no [`DEVLOG.md`](DEVLOG.md).
* Metodologia de design aplicada à interface web inspirada em [*unslop*](https://github.com/heydamir/unslop) por Damir Sokolovsky (`@heydamir`), sob licença CC BY 4.0.
* Dados estruturados derivados do projeto open-source [`tibiawiki-sql`](https://github.com/Galarzaa90/tibiawiki-sql) e dados dinâmicos consumidos da [`TibiaData API v4`](https://tibiadata.com/).
