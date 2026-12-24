# Partner and sales tools

Besides the main CRM, the system has five smaller portals for channel partners, the people who manage them, the
sales floor and the owner. They share the CRM's database, sign-in and access rules, so there is one source of truth.

Engineering patterns only: no prices, inventory, agreement text, partner identifiers or partner names are shown.

```mermaid
flowchart LR
  classDef ui fill:#0B1F3A,stroke:#0B1F3A,color:#ffffff
  classDef svc fill:#0F766E,stroke:#0F766E,color:#ffffff
  classDef data fill:#F5F1E6,stroke:#B08D2B,color:#0B1F3A
  E["Empanelment form<br/>(public)"]:::ui --> R["Review queue<br/>Super Admin / CRM"]:::svc --> P[("Partner register")]:::data
  CP["Partner lead registration"]:::ui --> A["Attribution rules"]:::svc --> L[("Leads")]:::data
  P --> A
  B["BDM portal"]:::ui -->|own partners only| P
  CS["Cost sheet portal"]:::ui --> I[("Shared inventory")]:::data
  O["Control plane<br/>(owner, passkeys)"]:::ui --> POL["Policy · releases · ledger"]:::svc
```

## 1. Channel partner empanelment

A public form where a broker or firm applies to become a channel partner.

- **An application is only an application.** It stays *Pending Review* until a Super Admin or CRM approves it, asks
  for more information or rejects it. The history is kept in every case.
- **Partner codes are issued by the server on approval**, from a year counter under a row lock with a unique index,
  so two approvals at the same moment can't get the same code. Existing codes are never changed or reused.
- **Duplicate prevention.** An active partner, or an application still under review, with the same normalised mobile
  number or registration number blocks a new application. The check runs in a transaction with an advisory lock on
  the number. Similar emails or firm names only *flag* the application for the reviewer; nothing is merged
  automatically, and the applicant is never told whose record matched.
- **Idempotent submission.** The form sends a submission key, so a retry returns the same reference instead of
  creating a second application.
- **Sensitive fields are protected.** Bank account numbers are encrypted at rest (AES-256-GCM, with the key only on the
  server), shown masked, revealed in full only through an audited action by authorised roles, and never exported or
  logged. Without the key, the form refuses applications rather than storing them unprotected (fail closed).
- **No document uploads.** The form accepts no files, so there are no attachments to secure.
- **Agreements are drafts.** The partner agreement is generated from approved text and marked *for signature*. The
  system never marks it as executed.

## 2. Partner lead registration

Partners register the customers they bring. Who gets the credit matters, because it decides commission, so the rules
are strict and explainable. A lead is credited to a partner only by one of:

1. an explicit link set by a Super Admin;
2. the partner's mobile number matching **exactly one** registered partner;
3. a firm name matching a spelling the Super Admin has confirmed.

**Nothing is inferred from similar-looking names.** Competing claims on the same customer go to a review queue
rather than being decided automatically.

## 3. BDM portal

Business development managers look after a portfolio of partner relationships.

- **Scope is decided on the server.** A BDM sees only the partners assigned to them, effective from the assignment
  date. The browser never decides scope.
- **Privacy by default.** Customer and partner phone numbers leave the server masked. Bank details, contract terms and
  sales notes are never read by this module.
- **Least privilege.** BDMs log calls, meetings and notes and update relationship status, but cannot assign, link,
  delete, export or change settings. "Empanelled" status can only be set by the empanelment workflow, not by hand.
- Attendance for field work is recorded alongside.

## 4. Cost sheet portal

A sales tool showing unit availability so the sales floor quotes from current information.

- **One shared inventory.** It is served from the same PostgreSQL database, so every portal sees the same unit status.
- **Two levels of access.** Sales staff can view inventory and make limited status changes. Administration (editing
  inventory, configuration, marking units sold) needs a Super Admin sign-in.
- **No second password system.** The admin sign-in is checked by the CRM itself (over a local connection), so password
  rules, lockouts, session expiry and the login audit stay in one place.
- **Everything is audited**, and features not enabled on the server return a clear error instead of silently storing
  anything.

## 5. Control plane

A separate admin application for the business owner.

- **Passkey sign-in** (WebAuthn) — no passwords.
- **Access policy.** Role baselines and per-person overrides, versioned, with every change in an append-only ledger.
- **Release approval.** Release candidates that have passed the gates are approved and deployed from here, with a fresh
  passkey check (see [Release engineering](release-engineering.md)).
- **Per-sender intake keys.** Each lead source gets its own key, shown once when created and stored only as a
  SHA-256 hash. Replacing a key keeps the old one working for a grace period so no leads are lost; a key can be
  switched off at once. The control plane sees counts per sender, never the leads themselves.
- **Health checks** for the running system.

See [Access control](access-control.md) for how these rules apply across the whole system.
