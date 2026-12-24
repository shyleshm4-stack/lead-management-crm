# Architecture

## Starting point

The system began as a Google Apps Script web app: five `.gs` files of roughly 12,700 lines, with Google Sheets as the
database. It worked, but it was slow, hit Apps Script quotas, had no real tests and could not be versioned or rolled
back properly.

## The port: keep the rules, replace the runtime

Rewriting thousands of lines of business rules from scratch would have meant re-discovering every edge case the team
had already paid for. Instead the port kept the Apps Script code and replaced what was underneath it:

1. **Shims for the Google services.** `SpreadsheetApp`, `PropertiesService`, `LockService`, `Utilities` and similar
   were re-implemented in Node.js so the original functions could run unchanged inside a Node `vm` context.
2. **Sheets → PostgreSQL.** Each sheet became a table with the same column shape. A storage layer translates the
   sheet-style reads and writes into SQL, so the business code did not need to change.
3. **A serialised dispatcher.** Apps Script code assumes it runs one request at a time. Calls into it go through a
   single queue so that assumption still holds, while new Node.js modules (reports, accountability, imports) run
   outside the queue and talk to PostgreSQL directly.
4. **Strangler pattern.** New features are written as plain Node.js modules; old ones are moved out of the Apps Script
   layer only when there is a reason to touch them.

```mermaid
flowchart LR
  classDef old fill:#F5F1E6,stroke:#B08D2B,color:#0B1F3A
  classDef new fill:#0F766E,stroke:#0F766E,color:#ffffff
  R["HTTP request"] --> Q["Serialised queue"]:::new --> GAS["Original Apps Script<br/>functions (unchanged)"]:::old
  GAS --> SH["Google-service shims<br/>Spreadsheet · Properties · Lock"]:::new --> PG[("PostgreSQL<br/>sheet-shaped tables")]
  R --> NM["New Node.js modules<br/>reports · accountability · imports"]:::new --> PG
```

**Trade-off:** the sheet-shaped tables are not a clean relational design, and the queue limits throughput. For one
company's sales team that is acceptable; it bought a working system quickly and kept behaviour identical.

## Runtime

- One Node.js process for the API (managed by PM2) behind nginx, which also serves the built front end.
- PostgreSQL on the same server, with scheduled backups.
- Background jobs inside the API process on timers: assignment, reminders, imports, accountability checks.
- A separate small admin process (the "control plane") for the owner: access policy, releases, audit — signed in with
  passkeys.

## Data model (generic)

Described in generic terms; no real schema is reproduced.

| Entity | Purpose |
|---|---|
| Person | One prospective buyer, keyed by a normalised phone number |
| Enquiry | One interest in one project from one source; a person can have several |
| Assignment | Which staff member owns an enquiry, and since when |
| Activity | Calls, remarks, follow-ups, site visits — always credited to the person who did them |
| Staff, role, attendance | Who can work, what they can see, whether they are present today |
| Pool | The rotation of staff for each project |
| Policy, override | Role baselines and per-person allow/deny rules, versioned |
| Audit | Who did what, when, from where |
