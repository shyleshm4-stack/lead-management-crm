# Access control

Every request is decided on the server. The browser only ever receives the rows and fields the person may see.

## Layers

1. **Role baseline.** Super Admin, Sales Head, CRM, Sales Executive, Marketing, BDM (partner manager). Each role has a
   fixed set of permissions.
2. **Per-person overrides.** An admin can allow or deny one permission for one person, with a written reason.
   **Deny always wins** — over the role and over any allow.
3. **Scope.** Own leads, a set of projects, or everything.
4. **Field shaping.** Phone numbers are masked unless the person has the permission to see them in full.
5. **Restricted mode.** If someone misses the contact deadline on an assigned lead, their account is narrowed until
   the lead is dealt with (see [CRM workflows](crm-workflows.md)).

```mermaid
flowchart LR
  classDef svc fill:#0F766E,stroke:#0F766E,color:#ffffff
  U["Request"] --> R1["Role baseline"]:::svc --> R2["Overrides<br/>deny wins"]:::svc --> R3["Scope"]:::svc --> R4["Restricted mode"]:::svc --> Q["Query + mask"]:::svc --> O["Response"]
```

The demo implements layers 1–4 in [`demo/src/rbac.ts`](../demo/src/rbac.ts).

## Sessions and sign-in

- Staff sign in with a password, stretched with a slow key-derivation function and a per-user salt; sessions are
  JWTs that expire.
- The owner's admin portal uses **WebAuthn passkeys** — no password at all — and every policy change is written to a
  versioned ledger.
- Sensitive owner actions (approving a release, granting temporary access) need a fresh passkey check.

## Temporary access

A person in restricted mode can ask for temporary access. An admin can grant it until a set time, or restore full
access. The person is notified, and the decision is recorded in the audit log.
