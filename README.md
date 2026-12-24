# Lead Management CRM — engineering case study

> **What this is:** a public write-up of a private, in-house CRM / sales-operations system built for a real-estate
> developer in India. It shows the architecture, workflows and engineering method, and includes a **small demo written
> from scratch** that runs on synthetic data.
>
> **What this is not:** the system's source code, data or configuration. The original repository is private and
> unchanged. Nothing in this repository was copied from it.

## At a glance

| | |
|---|---|
| **Problem** | A sales team was running leads across ad forms, a website, missed calls, walk-ins and channel partners through a no-code CRM plus spreadsheets. Leads leaked, ownership was unclear and follow-ups were missed. |
| **What was built** | A self-hosted CRM: lead intake from every channel, fair Round Robin assignment, follow-up and site-visit tracking, telephony and messaging integrations, role-based access, accountability rules, dashboards and reports. |
| **Stack** | Node.js · Express 5 · PostgreSQL · React 19 · TypeScript (strict) · Vite · Tailwind CSS v4 · shadcn/ui · TanStack Query · Playwright · GitHub Actions · PM2 · nginx |
| **How it was built** | AI-assisted engineering: most implementation was written by Claude (Anthropic) in directed sessions, then reviewed, tested and released through human-controlled gates. See [How this was built](docs/ai-assisted-engineering.md). |
| **Status** | In production use by an internal team. Single company, single server. |

## Architecture

```mermaid
flowchart LR
  classDef ui fill:#0B1F3A,stroke:#0B1F3A,color:#ffffff
  classDef svc fill:#0F766E,stroke:#0F766E,color:#ffffff
  classDef data fill:#F5F1E6,stroke:#B08D2B,color:#0B1F3A
  classDef ext fill:#ffffff,stroke:#64748B,color:#0B1F3A,stroke-dasharray: 4 3
  SPA["Staff web app<br/>React + TypeScript"]:::ui -->|HTTPS + JWT| API["HTTP API<br/>Express 5"]:::svc
  Owner["Owner admin portal<br/>(passkeys)"]:::ui --> API
  API --> Policy["Access policy engine"]:::svc
  API --> Disp["Business rules<br/>(migrated Apps Script)"]:::svc --> DB[("PostgreSQL")]:::data
  Jobs["Background jobs"]:::svc --> DB
  Ext["Telephony · WhatsApp · ad forms ·<br/>Sheets · email · push"]:::ext <--> API
```

More diagrams (lead lifecycle, access control, integrations, deployment, and one clearly marked *planned* AI flow)
are in [`architecture/`](architecture/README.md).

## Documentation

| Document | Covers |
|---|---|
| [Architecture](docs/architecture.md) | System shape, the Apps Script → Node.js port, the data model in generic terms |
| [Front-end migration](docs/frontend-migration.md) | Moving from server-rendered pages to a typed React app, screen by screen |
| [Access control](docs/access-control.md) | Roles, per-person overrides, scoping, masking, restricted mode, passkeys |
| [CRM workflows](docs/crm-workflows.md) | Intake, de-duplication, Round Robin, follow-ups, site visits, accountability |
| [Integrations](docs/integrations.md) | Patterns used for telephony, messaging, ad forms, Sheets, email and push |
| [Release engineering & testing](docs/release-engineering.md) | Gates, release candidates, owner approval, immutable releases, rollback |
| [How this was built](docs/ai-assisted-engineering.md) | AI-assisted method, with commit-level evidence of who did what |
| [Partner and sales tools](docs/partner-and-sales-tools.md) | Partner empanelment and lead registration, BDM portal, cost sheet, control plane |
| [Decisions, limitations & roadmap](docs/decisions.md) | Trade-offs made, what is weak, what is next |
| [My role](docs/role.md) | What Shylesh did — confirmed by the business owner |

## Run the demo

The demo re-implements four core ideas (intake + de-duplication, Round Robin, the accountability rule, role-based
visibility) as small pure TypeScript functions with tests. It is **not** code from the CMS.

```bash
cd demo
npm ci
npm test          # 29 tests
npm run scenario  # a printed walkthrough on synthetic data
```

See [`demo/README.md`](demo/README.md) for the expected output.

## Honesty notes

- **Authorship.** Of 493 commits in the private repository, 269 were authored by Claude and 109 more were co-authored
  with Claude. Human commits are mainly merges, release commits and initial setup. The engineering judgement, review,
  testing discipline and release control described here are the human part; the bulk of the code is AI-generated.
- **No invented metrics.** Where numbers appear (commit counts, test counts) they come from the repository itself.
  No performance, revenue or scale claims are made.
- **No AI in the product.** The production system uses deterministic rules only. The one diagram showing AI assistance
  is labelled *planned*.

## Licence

MIT for the documentation and demo in this repository — see [LICENSE](LICENSE). Security notes: [SECURITY.md](SECURITY.md).
