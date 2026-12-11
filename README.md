# TrackFlow — AI Backoffice for a Two-Country Logistics Company

![TrackFlow — RAG support agent & AI-assisted RFP workflow](docs/linkedin/trackflow-thumbnail.png)

**A full-stack, AI-powered operations platform for a last-mile logistics and warehousing company with warehouses in Los Angeles and Zaragoza.**
It combines a customer-support agent grounded in company documents, a multi-agent RFP workflow with human approval, operational APIs, real-time UIs, telemetry and a security audit, all in one monorepo.

> TrackFlow is the business case of the 4Geeks Academy *AI Engineering* program: a fictional company with realistic constraints (two countries, two warehouses, legacy systems, bilingual users). This repository is my implementation of it, built end to end.

<!--
  DEMO VIDEO / SCREENSHOTS — uncomment and fill in when ready:

## Demo

▶️ **[Watch the 3-minute demo](https://YOUR-VIDEO-LINK)**

| Customer-support agent | RFP workflow | Inventory |
| --- | --- | --- |
| ![](docs/screenshots/agent.png) | ![](docs/screenshots/rfp.png) | ![](docs/screenshots/inventory.png) |
-->

---

## What it does

| Area | What I built |
| --- | --- |
| **Customer-support AI agent** | A LangGraph agent that answers customer questions grounded in the company knowledge base (RAG over Qdrant). It calls live tools (incidents, inventory) through an MCP server, remembers useful facts in Redis and refuses prompt-injection attempts before they reach the LLM. Real-time chat over WebSockets. |
| **AI-assisted RFP workflow** | Incoming RFP PDFs are converted to Markdown, classified and split by department (orchestrator → workers → synthesizer). Each department gets a generated draft that is evaluated automatically. Each department head then approves their own section independently (LangGraph `interrupt` + Postgres checkpointing). New tickets reach the backoffice live via Server-Sent Events. |
| **MCP server** | Exposes incidents and inventory as MCP tools, protected with OAuth 2.1 / OIDC bearer tokens (RFC 9728 metadata) and **per-tool scopes**: the support agent can read but never write. |
| **Operations APIs** | FastAPI + SQLModel services for inventory (stock always computed from entries/exits, per warehouse), incidents, suppliers, auth with password reset, and background jobs with Celery + Redis (including a dead-letter queue). |
| **Backoffice & website** | Next.js 16 / React 19 / Tailwind backoffice for warehouse operators (inventory, orders, incidents, RFPs, knowledge agent) and a public corporate website with a B2B lead form. |
| **Telemetry & reporting** | Event tracking with per-event property allowlists and no PII, stored in Postgres (JSONB), plus a weekly executive KPI pipeline and a nightly export job with run tracking. |
| **Sales forecasting** | A revenue-forecasting model (Random Forest on trend + seasonal residual) evaluated with time-series cross-validation, with a written diagnosis of its overfitting and the corrective action. |

## Architecture

```mermaid
flowchart LR
    subgraph UI["Frontends (Next.js)"]
        BO["Backoffice :3000"]
        WEB["Corporate website :3002"]
    end

    subgraph AI["AI layer"]
        KAPI["knowledge-api :8020<br/>LangGraph CX agent · RAG · guardrails · WebSocket chat"]
        MCP["MCP server :8010<br/>OAuth 2.1 + per-tool scopes"]
        RFP["RFP pipeline<br/>LangGraph multi-agent + human approval"]
    end

    subgraph OPS["Operations"]
        IAPI["incidents-api :8001<br/>inventory · incidents · RFP · SSE · telemetry"]
        CEL["Celery worker"]
    end

    subgraph DATA["Data"]
        PG[("Postgres / Supabase")]
        RD[("Redis")]
        QD[("Qdrant")]
        LLM(["LLM + embeddings API"])
    end

    BO -->|REST / SSE| IAPI
    BO -->|WebSocket| KAPI
    KAPI -->|MCP tools, bearer token| MCP
    MCP -->|REST| IAPI
    KAPI --> QD
    KAPI -->|agent memory| RD
    KAPI --> LLM
    IAPI --> PG
    IAPI -->|tasks| RD
    RD --> CEL
    CEL --> RFP
    RFP --> PG
    RFP --> LLM
```

## Engineering highlights

- **The agent only has one way to reach business data.** Tools go through the MCP server, and each tool checks its own OAuth scope. The token issued to the support agent has no write scopes, so it cannot create or change tickets even if the model is tricked into trying ([`mcps/trackflow-mcp/scopes.py`](mcps/trackflow-mcp/scopes.py)).
- **Guardrails before and after the LLM.** Instruction-override and jailbreak attempts, off-topic use, mixing policies between countries, and instructions hidden inside retrieved documents or tool output are all handled in code, not left to the model ([`services/knowledge-api/guardrails.py`](services/knowledge-api/guardrails.py)). Every decision is logged for auditing.
- **Human-in-the-loop that doesn't block.** In the RFP workflow, each department's approval pauses only its own branch of the graph. The others keep moving, and approvals can resume from a new process thanks to Postgres checkpoints ([`data/pipelines/rfp_intake/approval_graph.py`](data/pipelines/rfp_intake/approval_graph.py)).
- **Conflicts go to a named human, not to agents negotiating.** Detectable contradictions trigger a dedicated arbitration node with a fixed owner ([`arbitration.py`](data/pipelines/rfp_intake/arbitration.py)).
- **Reliable real-time.** SSE uses an outbox table so clients can reconnect with `Last-Event-ID` and replay what they missed. WebSocket chat authenticates before accepting any message.
- **Deliberate, documented design choices.** For example, agent memory lives in Redis, not in a vector DB, because it is looked up by exact key. It is also kept separate from the RAG collections so user-provided content can never pollute the knowledge base ([`memory_store.py`](services/knowledge-api/memory_store.py)).
- **Business rules enforced server-side.** Stock is never stored, only computed. Stock can never go negative (HTTP 400). Tracking numbers are required for dispatches. Telemetry never contains customer PII.

## Results & evidence

| What | Result | Evidence |
| --- | --- | --- |
| RAG retrieval quality | **Recall@3 = 0.80** on a hand-written test set | [`data/eval/retrieval_recall.json`](data/eval/retrieval_recall.json) |
| Agent security tests | **4 / 18 → 18 / 18 passing** after hardening | [`audit/security/`](audit/security/) |
| Guardrail bypass probe | Unicode full-width evasion and hidden instructions in external content: **not blocked → blocked / neutralized** | [`audit/security-ai/`](audit/security-ai/) |
| Server hardening (nginx, TLS, ports) | All verification checks pass | [`infra/hardening/`](infra/hardening/) |
| Revenue forecast | Validation RMSE ≈ 4.7 % of average monthly revenue; overfitting diagnosed and explained | [`data/eval/evaluation_report.md`](data/eval/evaluation_report.md) |
| Automated tests | 270+ test functions across agents, pipelines, MCP server and APIs | [`tests/`](tests/) |

## Tech stack

**AI:** LangGraph · LangChain MCP adapters · FastMCP · OpenAI (generation and embeddings) · Qdrant · RAG
**Backend:** Python · FastAPI · SQLModel · PostgreSQL (Supabase) · Redis · Celery · Prefect · WebSockets · SSE
**Frontend:** Next.js 16 · React 19 · TypeScript · Tailwind CSS
**Security:** OAuth 2.1 / OIDC (mcpauth) · JWT · scoped tokens · OWASP audit & NIST CSF 2.0 report · nginx hardening
**Data / ML:** pandas · scikit-learn · time-series cross-validation

## Run it locally

Requirements: Docker, Python 3.12 with [uv](https://docs.astral.sh/uv/), Node 20+, and an OpenAI API key for the agent.

```bash
# 1. Infrastructure: Postgres, Redis and Qdrant
docker run -d --name tf-demo-pg -p 127.0.0.1:5433:5432 \
  -e POSTGRES_USER=postgres -e POSTGRES_PASSWORD=<choose-a-password> -e POSTGRES_DB=trackflow postgres:16
docker run -d --name tf-demo-redis -p 127.0.0.1:6379:6379 redis:7-alpine
docker run -d --name tf-demo-qdrant -p 127.0.0.1:6333:6333 qdrant/qdrant:v1.13.4

# 2. Configuration: copy each example file and fill in your values
cp services/incidents-api/.env.example services/incidents-api/.env
cp services/knowledge-api/.env.example services/knowledge-api/.env
cp mcps/trackflow-mcp/.env.example     mcps/trackflow-mcp/.env
cp uis/backoffice/.env.local.example   uis/backoffice/.env.local

# 3. Dependencies (each Python service has its own .venv)
for d in services/incidents-api services/knowledge-api mcps/trackflow-mcp; do (cd $d && uv sync); done
(cd uis/backoffice && npm install) && (cd uis/website && npm install)

# 4. Start everything (APIs, Celery, OAuth dev issuer, MCP server, agent, frontends)
bash scripts/dev-all.sh          # status: bash scripts/dev-all.sh status · stop: bash scripts/dev-all.sh stop
```

| Service | URL |
| --- | --- |
| Backoffice | http://localhost:3000 |
| Corporate website | http://localhost:3002 |
| incidents-api (OpenAPI docs) | http://localhost:8001/docs |
| knowledge-api / agent | http://localhost:8020/docs |
| MCP server | http://localhost:8010/mcp |

Service tokens are generated on every start and only live in process memory; they are never written to disk.

## Repository map

| Folder | Contents |
| --- | --- |
| [`uis/`](uis/) | Backoffice, corporate website, talent-pipeline tracker (Next.js) |
| [`services/`](services/) | `incidents-api`, `knowledge-api` (agent), `reporting`, `job_runner` |
| [`mcps/trackflow-mcp/`](mcps/trackflow-mcp/) | MCP server, OAuth dev issuer, per-tool scopes |
| [`data/`](data/) | RAG indexing and retrieval, RFP multi-agent pipeline, KPI pipelines, evaluations |
| [`tests/`](tests/) | Agent, pipeline and API test suites, including security tests |
| [`audit/`](audit/) | Before/after evidence of the security audits |
| [`infra/`](infra/) | Server hardening (nginx, provisioning, verification) and cron jobs |
| [`docs/`](docs/) | Architecture proposal, RAG design, company knowledge base |
| [`pasos/`](pasos/) | Step-by-step implementation notes for each feature (Spanish) |

## About

Built by **Marc Juvanteny** as the capstone of the 4Geeks Academy AI Engineering program.
<!-- Add your LinkedIn: [LinkedIn](https://www.linkedin.com/in/YOUR-PROFILE) -->
