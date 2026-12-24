# Decisions, limitations & roadmap

## Key decisions

| Decision | Why | Cost |
|---|---|---|
| Run the Apps Script code on Node.js instead of rewriting it | Keep years of edge-case handling; ship fast | Sheet-shaped tables; a serialised queue |
| PostgreSQL, one server | Simple, cheap, easy to back up and restore | No horizontal scaling |
| React + strict TypeScript, screen by screen | Catch errors at compile time; no big-bang cut-over | Two front ends ran side by side for a while |
| All access decisions on the server | The browser can't be trusted | More API work per screen |
| Owner approves every release with a passkey | The business owner keeps control of production | Releases wait for one person |
| Immutable release directories | Instant rollback; no half-updated deploys | More disk use |
| Retire the third-party CRM | One source of truth, no sync drift | Migration effort |
| Deterministic rules, no AI in the product | Predictable, explainable, testable | No AI features for users |

## Known limitations

- The serialised queue in front of the Apps Script layer limits throughput.
- Much of the business logic still sits in the original Apps Script files, which are large and only partly covered by
  unit tests (browser tests cover the main paths).
- Single server: no high availability.
- Early history was kept outside git, so the repository history starts at the migration.

## Roadmap (planned, not built)

- Move the remaining Apps Script modules into typed Node.js modules, one at a time.
- Normalise the sheet-shaped tables where it pays off.
- Secret scanning on every push, with the gate failing on any finding.
- Optional AI assistance with human approval (summaries, follow-up suggestions) — see the *planned* diagram in
  [`architecture/`](../architecture/README.md).
