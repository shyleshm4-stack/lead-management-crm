# Architecture diagrams

Sources are the `.mmd` files in this folder; this page shows them rendered. Each is labelled **implemented** or **planned**.

## System overview (implemented)

```mermaid
%% Lead Management CRM - system overview (implemented). High level only: no hostnames, paths or provider configuration.
flowchart LR
  classDef ui fill:#0B1F3A,stroke:#0B1F3A,color:#ffffff
  classDef svc fill:#0F766E,stroke:#0F766E,color:#ffffff
  classDef data fill:#F5F1E6,stroke:#B08D2B,color:#0B1F3A
  classDef ext fill:#ffffff,stroke:#64748B,color:#0B1F3A,stroke-dasharray: 4 3

  subgraph Clients
    direction TB
    SPA["Staff web app<br/>React 19 + TypeScript"]:::ui
    Portals["Partner / BDM / kiosk pages"]:::ui
    Owner["Owner admin portal<br/>(passkey sign-in)"]:::ui
  end

  subgraph Server["Application server (Node.js)"]
    direction TB
    API["HTTP API · Express 5"]:::svc
    Policy["Access policy engine<br/>roles + per-person overrides"]:::svc
    Disp["Serialised dispatcher + business rules<br/>(migrated Apps Script code)"]:::svc
    Jobs["Background jobs<br/>assignment · reminders · imports · accountability"]:::svc
    API --> Policy
    API --> Disp
  end

  DB[("PostgreSQL")]:::data

  subgraph External["External services"]
    direction TB
    In["Inbound<br/>ad lead forms · website forms ·<br/>telephony call events"]:::ext
    Out["Outbound and two-way<br/>click-to-call · WhatsApp · email ·<br/>web push · Google Sheets (read-only poll)"]:::ext
  end

  Clients -->|HTTPS + JWT| API
  Disp --> DB
  Policy --> DB
  Jobs --> DB
  In -->|webhooks| API
  API <--> Out
  Jobs --> Out
  style Clients fill:#F8FAFC,stroke:#CBD5E1
  style Server fill:#F0FDFA,stroke:#99F6E4
  style External fill:#F8FAFC,stroke:#CBD5E1
```

## Lead lifecycle (implemented)

```mermaid
%% Lead lifecycle (implemented). Deadlines are configurable; no business thresholds are shown here.
flowchart TD
  classDef step fill:#0B1F3A,stroke:#0B1F3A,color:#ffffff
  classDef check fill:#0F766E,stroke:#0F766E,color:#ffffff
  classDef end1 fill:#F5F1E6,stroke:#B08D2B,color:#0B1F3A

  S["Lead source<br/>web form · ad form · missed call · walk-in · partner"]:::step
  I["Ingestion<br/>one intake path for every channel"]:::step
  V{"Validation +<br/>identity check"}:::check
  R["Repeat recorded<br/>(no second enquiry)"]:::end1
  A["Assignment<br/>Round Robin: present, in hours, not restricted"]:::step
  C["First contact<br/>call or remark"]:::step
  F["Follow-ups<br/>dated, reminded, monitored"]:::step
  SV["Site visit<br/>check-in + visit report"]:::step
  VR["Verification<br/>CRM / Sales Head review"]:::check
  O["Outcome<br/>booked · lost · nurture"]:::end1
  RP["Reporting<br/>dashboards · exports · team performance"]:::end1
  AC["Accountability<br/>missed deadline → task + restriction;<br/>untouched lead → reassigned"]:::check

  S --> I --> V
  V -->|duplicate| R
  V -->|new / linked| A --> C --> F --> SV --> O
  C -. deadline missed .-> AC
  AC -. reassign .-> A
  F --> VR
  SV --> VR
  O --> RP
  VR --> RP
```

## Access control (implemented)

```mermaid
%% Role-based access (implemented). Every request is decided on the server; the browser only receives what the person may see.
flowchart LR
  classDef ui fill:#0B1F3A,stroke:#0B1F3A,color:#ffffff
  classDef svc fill:#0F766E,stroke:#0F766E,color:#ffffff
  classDef data fill:#F5F1E6,stroke:#B08D2B,color:#0B1F3A

  U["Signed-in user<br/>(JWT session)"]:::ui --> P
  subgraph P["Permission decision (server)"]
    direction TB
    R1["Role baseline<br/>Super Admin · Sales Head · CRM ·<br/>Sales Executive · Marketing · BDM"]:::svc
    R2["Per-person overrides<br/>allow / deny, with a reason;<br/>deny wins"]:::svc
    R3["Project scope<br/>own leads · project · all"]:::svc
    R4["Accountability state<br/>restricted mode narrows access"]:::svc
    R1 --> R2 --> R3 --> R4
  end
  P --> Q["Query only permitted rows"]:::svc
  Q --> M["Shape fields<br/>e.g. phone numbers masked<br/>unless permitted"]:::svc
  M --> RESP["Response"]:::ui
  P --> AUD[("Audit log")]:::data
  OWN["Owner admin portal<br/>versioned policy, change ledger"]:::ui --> R2
```

## Integrations (implemented; one retired)

```mermaid
%% External integrations (implemented unless marked). Patterns only: no endpoints, keys, numbers or sheet identifiers.
flowchart LR
  classDef ext fill:#ffffff,stroke:#64748B,color:#0B1F3A
  classDef svc fill:#0F766E,stroke:#0F766E,color:#ffffff
  classDef data fill:#F5F1E6,stroke:#B08D2B,color:#0B1F3A
  classDef retired fill:#E5E7EB,stroke:#9CA3AF,color:#4B5563,stroke-dasharray: 4 3

  Ads["Ad lead forms"]:::ext -->|webhook + fetch,<br/>circuit breaker, reconcile| IN
  Web["Website forms"]:::ext -->|per-sender keys| IN
  Sh["Google Sheets"]:::ext -->|read-only polling,<br/>start-from-now baseline| IN
  Tel["Cloud telephony"]:::ext -->|call events,<br/>missed-call leads| IN
  IN["Intake + identity<br/>(idempotent)"]:::svc --> DB[("PostgreSQL")]:::data
  DB --> RT["Call routing<br/>to the recorded owner"]:::svc --> Tel
  WA["WhatsApp provider<br/>(swappable adapter)"]:::ext <--> WAs["Messaging service<br/>no automatic customer messages"]:::svc
  WAs --> DB
  DB --> N["Notifications"]:::svc --> M["Email (SMTP)"]:::ext
  N --> P["Web push"]:::ext
  CRM["Third-party CRM sync"]:::retired -. retired .- DB
```

## Release and deployment (implemented)

```mermaid
%% Release and deployment (implemented). Conceptual: no hostnames, paths, users or keys.
flowchart LR
  classDef dev fill:#0B1F3A,stroke:#0B1F3A,color:#ffffff
  classDef gate fill:#0F766E,stroke:#0F766E,color:#ffffff
  classDef prod fill:#F5F1E6,stroke:#B08D2B,color:#0B1F3A

  W["Work branch<br/>AI-assisted implementation"]:::dev --> L["Local gate<br/>all required suites<br/>(API + browser)"]:::gate
  L --> RC["Release-candidate branch"]:::dev --> CI["CI gate<br/>same suites on a clean runner"]:::gate
  CI --> AP["Owner approval<br/>(passkey on phone)"]:::gate
  AP --> H["Release helper on the server<br/>builds a NEW release directory,<br/>installs from lock file, runs checks"]:::prod
  H --> SW["Switch 'current' release<br/>+ health check"]:::prod
  SW --> PM["Process manager<br/>(Node API)"]:::prod
  RP["Reverse proxy<br/>TLS, static app"]:::prod --> PM
  PM --> DB[("PostgreSQL<br/>+ scheduled backups")]:::prod
  SW -. failed health check .-> RB["Roll back to the<br/>previous release"]:::prod
```

## AI-assisted operations (PLANNED — not built)

```mermaid
%% AI-assisted operations - PLANNED / CONCEPTUAL. Not implemented in the CMS today: the production system uses
%% deterministic, rule-based logic only (an earlier experimental AI assistant was removed).
flowchart LR
  classDef planned fill:#ffffff,stroke:#B08D2B,color:#0B1F3A,stroke-dasharray: 5 4
  classDef human fill:#0B1F3A,stroke:#0B1F3A,color:#ffffff

  D["Data ingestion"]:::planned --> V["Validation"]:::planned --> R["Deterministic processing<br/>(rules first)"]:::planned
  R --> AI["AI assistance<br/>suggest / summarise / flag"]:::planned
  AI --> H["Human approval"]:::human
  H --> X["Action"]:::planned
  H --> AUD["Audit trail"]:::planned
  AI --> AUD
```
