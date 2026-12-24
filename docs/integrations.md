# Integrations

Patterns only: no endpoints, keys, phone numbers, sheet IDs or account identifiers are given.

| Integration | Direction | Pattern |
|---|---|---|
| Ad lead forms | In | Webhook plus a fetch of the full lead; a circuit breaker stops retry storms; a periodic reconcile catches anything a webhook missed |
| Website forms | In | Each sender has its own key, so one leaked key can be revoked without affecting others |
| Google Sheets | In (read-only) | Polling with a "start from now" baseline, so turning a sheet on never floods the system with old rows |
| Cloud telephony | In and out | Call events and missed-call leads come in; click-to-call goes out; inbound calls route to the lead's recorded owner |
| WhatsApp | Both | Behind an adapter so the provider can be swapped; **no automatic customer messages** — a person always sends |
| Email (SMTP) | Out | Internal notifications and reports only |
| Web push | Out | Staff reminders (follow-ups due, new lead assigned) |
| Third-party CRM sync | — | **Retired.** It was replaced once the in-house system covered everything it did |

```mermaid
flowchart LR
  classDef ext fill:#ffffff,stroke:#64748B,color:#0B1F3A
  classDef svc fill:#0F766E,stroke:#0F766E,color:#ffffff
  A["Ad forms"]:::ext --> IN["Intake<br/>(idempotent)"]:::svc
  W["Website"]:::ext --> IN
  S["Sheets"]:::ext --> IN
  T["Telephony"]:::ext --> IN
  IN --> DB[("PostgreSQL")]
  DB --> N["Notifications"]:::svc --> M["Email / push"]:::ext
```

## Principles

- **Every inbound path is idempotent** and goes through the same intake function as everything else.
- **Fail closed, recover later.** If a provider is down, events are retried with back-off and reconciled, not dropped.
- **Secrets live only on the server**, in environment files outside the code. Nothing provider-specific is in the
  front end.
- **No automatic outbound customer contact.** Messages to customers are always sent by a person.
