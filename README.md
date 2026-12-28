# TrackFlow

**Two warehouses, eight carriers, one place to run them.**

TrackFlow is a fictional logistics company with warehouses in Los Angeles and Zaragoza. The company is made up; the software is real: a backoffice for its daily operations, a customer service agent that answers from company documents, and a workflow where AI drafts sales proposals and people approve them.

> A full-stack AI project by Marc Juvanteny, built on the business case of the 4Geeks Academy AI Engineering program.

| | |
|---|---|
| **Demo** | [Open the live demo](https://trackflow-ai-backoffice.vercel.app) and choose **Continue as guest**. No account needed, in English or Spanish. |
| **Component library** | [Open Storybook](https://trackflow-ai-backoffice.vercel.app/storybook) |
| **UI kit** | [PDF](docs/ui-kit/trackflow-ui-kit.pdf) |

<p align="center">
  <img src="docs/ui-kit/trackflow-ui-kit.png" alt="TrackFlow UI kit: colors, typography, buttons, form fields, status badges and notifications." width="640">
</p>

## The idea

Each warehouse works with its own system, so nobody sees all the stock. Customer questions are answered by hand. Every request for proposal (RFP) goes from department to department before Sales can reply.

The question behind the project: **how much of that work can AI take on without losing control of it?** The answer here is that AI looks things up and writes drafts, and people make the decisions.

It is for warehouse staff, logistics coordinators, customer service and sales.

## What it does

- **Inventory:** products, inbound and outbound orders, with stock kept separately for each warehouse.
- **Incidents and suppliers:** tickets with a category, a site and a status, CSV analysis in the background, and a supplier directory.
- **Customer service agent:** a live chat that answers from the company's documents and can look up incidents and inventory.
- **RFP workflow:** reads the PDF, splits the work by department, drafts each section, checks it, and waits for each department head to approve.
- **Reporting and forecasting:** event telemetry, a weekly KPI pipeline and a revenue forecasting model.

## Decisions worth explaining

- **Read and write are separate permissions.** The agent reaches incidents and inventory through an MCP server, and each tool checks its own OAuth scope. The inventory tool can never write. ([`scopes.py`](mcps/trackflow-mcp/scopes.py))
- **Guardrails live in code, not only in the prompt.** Attempts to override instructions are blocked before they reach the model, and instructions hidden inside documents are neutralized. ([`guardrails.py`](services/knowledge-api/guardrails.py))
- **An approval only pauses its own branch.** If one department is slow, the others keep going. Progress is saved in Postgres, so it can resume later. ([`approval_graph.py`](data/pipelines/rfp_intake/approval_graph.py))
- **Conflicts go to a named person.** When two sections contradict each other, the workflow sends the decision to a fixed owner. Agents don't negotiate. ([`arbitration.py`](data/pipelines/rfp_intake/arbitration.py))
- **Stock is calculated, never stored.** It is always entries minus exits, and an exit that would leave it below zero is rejected.
- **Live updates survive a lost connection.** The browser reconnects and receives the events it missed. ([`rfp_events.py`](services/incidents-api/routers/rfp_events.py))

## Results

| What | Result | Evidence |
|---|---|---|
| Agent security tests | From 4 of 18 passing to 18 of 18 | [`audit/security`](audit/security/) |
| Revenue forecast | Average validation error (RMSE) of 4.65% of monthly revenue. The model overfits, and the report explains why | [`evaluation_report.md`](data/eval/evaluation_report.md) |

## Built with

Next.js, React, TypeScript and Tailwind CSS · Storybook · Python, FastAPI and SQLModel · PostgreSQL (Supabase), Redis, Celery and Qdrant · LangGraph and FastMCP · scikit-learn and Prefect

## Run it locally

**The demo and Storybook** only need Node.js 20.19 or later:

```bash
cd uis/backoffice
npm install
npm run dev:demo     # demo: http://localhost:3000
npm run storybook    # component library: http://localhost:6006
```

The demo uses the real interface with a simulated API. Data is fictional, the agent's answers are scripted, and everything resets when you reload.

**The full system** also needs Docker, Python 3.12 with [uv](https://docs.astral.sh/uv/), and an OpenAI API key. Copy each `.env.example` file (`.env.local.example` in the backoffice), fill in your values, install each service with `uv sync`, and then:

```bash
bash scripts/dev-all.sh          # start everything
bash scripts/dev-all.sh stop     # stop everything
```

| Service | What it does |
|---|---|
| [`services/incidents-api`](services/incidents-api/) | Inventory, incidents, suppliers, RFPs and login |
| [`services/knowledge-api`](services/knowledge-api/) | Customer service agent and chat |
| [`mcps/trackflow-mcp`](mcps/trackflow-mcp/) | Tools the agent can use |
| [`services/reporting`](services/reporting/) | Weekly KPIs |

## Where things are

- [`uis/`](uis/): backoffice, public website and a hiring tracker.
- [`services/`](services/): the APIs and background jobs.
- [`data/`](data/): document search, the RFP workflow, data pipelines and evaluations.
- [`tests/`](tests/): agent, workflow and API tests. Some services also keep their own.
- [`docs/`](docs/): architecture, design notes and the company documents the agent reads.
- [`pasos/`](pasos/): working notes for each feature, in Spanish.
