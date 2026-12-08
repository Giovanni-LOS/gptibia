<div align="center">
  <img src="web/public/favicon.svg" width="48" height="48" alt="GPTibia" />
  <h1>GPTibia</h1>
  <p>
    <strong>Agente tático multimodal para Tibia com RAG vetorial, consultas SQL estruturadas e dados ao vivo em nuvem.</strong>
  </p>
  <p>
    Disciplina de Desenvolvimento de Agentes de Inteligência Artificial (DAIA) · Instituto Federal de Brasília (IFB)
  </p>

  <p>
    <a href="#mapa-de-avaliacao">Mapa de Avaliação</a> ·
    <a href="#arquitetura">Arquitetura</a> ·
    <a href="#estrutura-do-repositorio">Estrutura</a> ·
    <a href="#execucao-local">Execução Local</a> ·
    <a href="#publicacao-no-github-pages">GitHub Pages</a> ·
    <a href="DEVLOG.md">DevLog</a>
  </p>
</div>

---

## Visão Geral

O **GPTibia** responde dúvidas de jogadores sobre hunts, bestiário, equipamentos, quests e status de servidores combinando três camadas independentes orquestradas via **n8n**:

* **Contexto e mecânicas (RAG):** busca semântica em `Supabase pgvector` (`public.documents`) com **2.611 documentos** (`2.626 chunks`, `text-embedding-3-small`).
* **Fatos e atributos exatos (SQL):** consultas *read-only* no schema `tibiawiki` via Edge Function [`tibiawiki-api`](supabase/functions/tibiawiki-api/index.ts), evitando alucinações numéricas em HP, fraquezas elementais, armas e recompensas.
* **Estado em tempo real:** integração ao vivo com a **TibiaData API v4** para população de mundos, tipo de PvP, personagens online e mortes recentes.

Os dois canais consumidores — **Telegram Bot** e **Aplicação Web (`web/`)** — compartilham o mesmo agente, prompt e isolamento de memória por sessão.

---

<h2 id="mapa-de-avaliacao">Mapa de Avaliação (DAIA)</h2>

Localização direta dos entregáveis da disciplina e dos serviços ativos para verificação:

| Etapa / Artefato | Onde inspecionar | Descrição |
| :--- | :--- | :--- |
| **EA1 · Especificação e Casos de Teste** | [`docs/specs/comportamento_agente.md`](docs/specs/comportamento_agente.md) · [`docs/specs/testes_comunicacao.md`](docs/specs/testes_comunicacao.md) | Persona, regras anti-alucinação, *System Message* e matriz `CT01`–`CT11`. |
| **EA2 · RAG + Contrato Webhook HTTP** | [`docs/API_WEBHOOK.md`](docs/API_WEBHOOK.md) · [`ENTREGA_EA2_GPTIBIA.txt`](docs/deliverables/ENTREGA_EA2_GPTIBIA.txt) | Contrato `POST`, validação `HTTP 400`, ingestão vetorial e documento `.txt` de entrega. |
| **EA3 · Sistema Completo em Produção** | [`workflows/gptibia_unified_workflow.json`](workflows/gptibia_unified_workflow.json) · [`web/`](web/) · [`ENTREGA_EA3_GPTIBIA.txt`](docs/deliverables/ENTREGA_EA3_GPTIBIA.txt) | Workflow unificado (Telegram + Web), frontend React/TS, Edge Function 24/7 e entrega `.txt`. |
| **Webhook do Agente (Ativo)** | `POST https://n8n.incluc0de.com.br/webhook/gptibia-chat` | Endpoint público consumido pela aplicação web ([workflow n8n](https://n8n.incluc0de.com.br/workflow/AbSeHbMVcVZNaaCg)). |
| **Telemetria da Base (Ao Vivo)** | [`tibiawiki-api/health`](https://laqjrfeigqoxpycuyhvn.supabase.co/functions/v1/tibiawiki-api/health) | Contagens verificadas de documentos RAG, criaturas, itens e quests no Supabase. |

<details>
<summary>Exemplo rápido de validação HTTP via terminal (<code>curl</code>)</summary>

```bash
curl -X POST https://n8n.incluc0de.com.br/webhook/gptibia-chat \
  -H "Content-Type: application/json" \
  -d '{
    "message": "Qual o ataque, defesa e peso da Magic Sword?",
    "sessionId": "avaliacao-01"
  }'
```

* Requisições sem `message` retornam `HTTP 400` com `{"ok":false,"error":"Campo 'message' é obrigatório no JSON de entrada."}`.
* O reaproveitamento de `sessionId` mantém contexto conversacional entre turnos (`CT06`).

</details>

---

<h2 id="arquitetura">Arquitetura</h2>

```text
  Aplicação Web (React / TS)               Telegram Bot API
             │                                     │
             ▼                                     ▼
  Webhook POST /webhook/gptibia-chat        Telegram Trigger
             │                                     │
             └────────► Normalização + Memória ◄───┘
                                  │
                                  ▼
                      AI Agent (GPTibia / OpenAI)
                        ├── Supabase pgvector (2.611 docs RAG)
                        ├── Edge Function tibiawiki-api (quest / creature / item / sql)
                        └── TibiaData API v4 (mundos e personagens ao vivo)
```

| Camada | Stack | Responsabilidade |
| :--- | :--- | :--- |
| **Orquestração** | `n8n` `1.98.1` (`@n8n/n8n-nodes-langchain`) + OpenAI | Roteamento multi-canal, memória por sessão e *tool calling*. |
| **Dados em Nuvem** | Supabase (`PostgreSQL 17`, `pgvector`, Deno Edge Functions) | Armazenamento vetorial e consultas SQL estruturadas *read-only*. |
| **Frontend Web** | React 19, TypeScript, Vite, Tailwind CSS v4, shadcn/ui, `cmdk`, `sonner`, `motion` | Interface orientada ao jogador, contexto de personagem e busca `Ctrl+K`. |
| **Qualidade & Base** | `tibiawiki-sql` (`9.0.0`), Python `unittest`, GitHub Actions | Geração de corpus, validação de integridade e 18 testes automatizados. |

---

<h2 id="estrutura-do-repositorio">Estrutura do Repositório</h2>

| Diretório / Arquivo | Conteúdo |
| :--- | :--- |
| [`workflows/`](workflows/) | Templates n8n versionados sem segredos (`unified`, `ingestion` e pasta [`legacy/`](workflows/legacy/)). |
| [`web/`](web/) | Aplicação frontend em React + TypeScript + Tailwind CSS v4 + shadcn/ui. |
| [`supabase/`](supabase/) | Código-fonte da Edge Function [`tibiawiki-api`](supabase/functions/tibiawiki-api/index.ts). |
| [`docs/`](docs/) | Documentação técnica ([`API_WEBHOOK.md`](docs/API_WEBHOOK.md), [`ARQUITETURA_DADOS.md`](docs/ARQUITETURA_DADOS.md)), [`specs/`](docs/specs/), [`deliverables/`](docs/deliverables/) e [`archive/`](docs/archive/). |
| [`scripts/`](scripts/) | Scripts Python/Bash para snapshot local, exportação RAG, ingestão e automação n8n. |
| [`tests/`](tests/) | Suíte de testes unitários automatizados em Python (`unittest`). |
| [`infra/`](infra/) | Docker Compose e servidor MCP legado preservados para execução local alternativa. |
| [`.github/workflows/`](.github/workflows/) | Pipeline de build e publicação automática no GitHub Pages ([`pages.yml`](.github/workflows/pages.yml)). |
| [`DEVLOG.md`](DEVLOG.md) | Registro cronológico completo de decisões técnicas, diagnósticos e marcos do projeto. |

<details>
<summary>Ver árvore expandida dos arquivos</summary>

```text
gptibia/
├── .github/workflows/pages.yml
├── docs/
│   ├── API_WEBHOOK.md
│   ├── ARQUITETURA_DADOS.md
│   ├── archive/base_conhecimento_gptibia.json
│   ├── deliverables/
│   │   ├── ENTREGA_EA2_GPTIBIA.txt
│   │   └── ENTREGA_EA3_GPTIBIA.txt
│   └── specs/
│       ├── comportamento_agente.md
│       └── testes_comunicacao.md
├── infra/
│   ├── compose.tibiawiki-mcp.yml
│   └── mcp/tibiawiki_sse_server.mjs
├── scripts/
│   ├── configure_n8n_http_workflow.py
│   ├── create_tibiawiki_views.py
│   ├── export_rag_knowledge.py
│   ├── ingest_supabase_knowledge.py
│   ├── start_tibiawiki_http_api.sh
│   ├── tibiawiki_http_api.py
│   ├── update_tibiawiki_db.sh
│   └── validate_tibiawiki_db.py
├── supabase/functions/tibiawiki-api/index.ts
├── tests/
│   ├── test_export_rag_knowledge.py
│   ├── test_ingest_and_workflows.py
│   ├── test_tibiawiki_http_api.py
│   └── test_tibiawiki_views.py
├── web/
│   ├── public/ (codex-hero.webp, favicon.svg)
│   ├── src/ (App.tsx, components/, data/, types/, lib/)
│   ├── index.html
│   ├── package.json
│   ├── tsconfig.json
│   ├── vercel.json
│   └── vite.config.ts
├── workflows/
│   ├── gptibia_ingestion_workflow.json
│   ├── gptibia_unified_workflow.json
│   └── legacy/
│       ├── gptibia_n8n_workflow.json
│       └── gptibia_telegram_workflow_mcp_sse.json
├── DEVLOG.md
└── README.md
```

</details>

---

<h2 id="execucao-local">Execução Local</h2>

### Aplicação Web (`web/`)

```bash
npm --prefix web install
npm --prefix web run typecheck
npm --prefix web run dev
```

### Suíte de Testes (Python)

```bash
python3 -m unittest discover -s tests -v
```

<details>
<summary>Scripts opcionais de snapshot local e configuração do template n8n</summary>

```bash
# Regenerar SQLite local e corpus JSON a partir do tibiawiki-sql
./scripts/update_tibiawiki_db.sh

# Injetar endpoint e token local em workflows/gptibia_unified_workflow.local.json (ignorado pelo Git)
./scripts/configure_n8n_http_workflow.py \
  --api-url https://laqjrfeigqoxpycuyhvn.supabase.co/functions/v1/tibiawiki-api
```

</details>

---

<h2 id="publicacao-no-github-pages">Publicação no GitHub Pages</h2>

O deploy contínuo está definido em [`.github/workflows/pages.yml`](.github/workflows/pages.yml) (com `base: "./"` em [`vite.config.ts`](web/vite.config.ts)):

1. No repositório do GitHub, acesse **Settings** → **Pages**.
2. Em **Build and deployment → Source**, selecione **GitHub Actions**.
3. Na aba **Actions**, execute o workflow **Deploy GPTibia Web to GitHub Pages** (ou realize push em `web/`).
4. Após a conclusão, a aplicação ficará disponível em `https://giovanni-los.github.io/gptibia/`.

---

## Referências e Créditos

* **Documentação detalhada:** [`DEVLOG.md`](DEVLOG.md), [`docs/API_WEBHOOK.md`](docs/API_WEBHOOK.md) e [`docs/ARQUITETURA_DADOS.md`](docs/ARQUITETURA_DADOS.md).
* **Fontes de dados:** [`tibiawiki-sql`](https://github.com/Galarzaa90/tibiawiki-sql) e [`TibiaData API v4`](https://tibiadata.com/).
* **Design system da interface web:** inspirado em [`unslop`](https://github.com/heydamir/unslop) por Damir Sokolovsky (`@heydamir`), licença CC BY 4.0.
