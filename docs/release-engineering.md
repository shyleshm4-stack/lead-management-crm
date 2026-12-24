# Release engineering & testing

## Gates

```mermaid
flowchart LR
  classDef dev fill:#0B1F3A,stroke:#0B1F3A,color:#ffffff
  classDef gate fill:#0F766E,stroke:#0F766E,color:#ffffff
  classDef prod fill:#F5F1E6,stroke:#B08D2B,color:#0B1F3A
  W["Work branch"]:::dev --> L["Local gate"]:::gate --> RC["Release candidate"]:::dev --> CI["CI gate"]:::gate --> AP["Owner approval<br/>(passkey)"]:::gate --> D["New release dir<br/>+ health check"]:::prod
  D -. fails .-> RB["Roll back"]:::prod
```

1. **Local gate.** A script runs every required test suite (API and browser). A release candidate cannot be pushed
   unless it passes. At the time of writing the gate ran about 110 suites with a little over 3,300 checks.
2. **Release-candidate branch.** Only `rc/*` branches are pushed by the developer. Nobody pushes straight to production.
3. **CI gate.** GitHub Actions runs the same suites on a clean machine.
4. **Owner approval.** The business owner approves each release from a phone, with a passkey. Signed tags alone do not
   deploy anything.
5. **Immutable releases.** Each release is built into its own new directory from the exact commit, dependencies are
   installed from the lock file, checks run, and only then is the "current" pointer switched.
6. **Health check and rollback.** If the health check fails, the pointer goes back to the previous release.

## Testing approach

- **Tests travel with the change.** Every release candidate adds or updates the tests for what it changes; the list of
  required suites is itself checked by the gate, so a suite cannot be quietly dropped.
- **Time is injected.** Rules that depend on deadlines (contact windows, working hours) take "now" as a parameter so
  tests can move the clock instead of waiting.
- **Synthetic data only.** Test fixtures never use real customers.
- **Browser tests for the money paths.** Lead creation, assignment, follow-ups and reports are covered by Playwright.

The demo follows the same rules on a small scale: strict TypeScript, injected time, synthetic data and a CI workflow.
