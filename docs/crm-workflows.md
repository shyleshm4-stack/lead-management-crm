# CRM workflows

```mermaid
flowchart TD
  classDef step fill:#0B1F3A,stroke:#0B1F3A,color:#ffffff
  classDef check fill:#0F766E,stroke:#0F766E,color:#ffffff
  S["Any source"]:::step --> I["One intake path"]:::step --> V{"Validate +<br/>identity"}:::check
  V -->|repeat| R["Recorded, not duplicated"]
  V -->|new / linked| A["Round Robin"]:::step --> C["First contact"]:::step --> F["Follow-ups"]:::step --> SV["Site visit"]:::step --> O["Outcome"]
  C -. deadline missed .-> AC["Accountability"]:::check -. reassign .-> A
```

## 1. One intake path

Ad forms, the website, missed calls, walk-ins and channel partners all go through **one** intake function. It
normalises the phone number, validates the input (and reports every problem at once), then decides:

| Case | Result |
|---|---|
| New phone | New person + new enquiry |
| Same phone, same project, recently | A **repeat** — recorded against the existing enquiry, not duplicated |
| Same phone, same project, later | A new enquiry **linked** to the earlier one; the earlier owner is never overwritten |
| Same phone, another project | A separate enquiry linked to the same person |

Intake is idempotent: the same webhook delivered twice does not create two leads.

## 2. Round Robin assignment

Each project has a pool of staff. A new enquiry goes to the next person in rotation who is:

- marked present today,
- inside working hours (outside them, the lead waits rather than going to someone asleep),
- in that project's pool,
- not in restricted mode.

## 3. Follow-ups and site visits

Every contact is logged as a call or a remark and credited to **whoever did it**, not the current owner — so reports
show real effort. Follow-ups have dates and reminders. Site visits have a check-in and a visit report, which CRM or a
Sales Head verifies.

## 4. Accountability

A newly assigned lead must be acted on (a call or a remark) within a set number of hours.

- **Miss the deadline** → a task appears and the owner's account goes into restricted mode.
- **Still untouched a little later** → the lead moves to the next eligible person in Round Robin, never back to the
  same person. Restriction lifts automatically once nothing is overdue.

The hours are configuration, not code. The demo uses example values.

## 5. Reporting

Dashboards and downloadable reports by source, project, stage and person, with activity credited to the doer.

The demo ([`demo/`](../demo/README.md)) implements steps 1, 2 and 4.
