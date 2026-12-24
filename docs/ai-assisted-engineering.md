# How this was built: AI-assisted engineering

Most of the code in the CRM described here was written by **Claude** (Anthropic), working in directed sessions. This page
says that plainly and shows the evidence, because a portfolio that blurred it would be misleading.

## Evidence from the private repository

Counted from the full git history (all branches), 27 Nov – 18 Dec 2026, when the codebase was moved to git:

| Author | Commits | What they are |
|---|---:|---|
| Claude | 269 | Implementation, tests, docs |
| Shylesh's account | 202 | 90 merges · 109 co-authored with Claude · 3 written by hand (initial repository setup) |
| Business owner | 22 | Release commits |
| **Total** | **493** | |

Before that date the system existed as an Apps Script project, and its earlier history was not kept in git, so it is
not counted here.

## The method

1. **Specify.** Each change starts from a written brief: the business rule, edge cases, what must not change.
2. **Ask before building.** Open questions are settled with the business owner before code is written.
3. **Generate.** Claude implements the change and its tests on a work branch.
4. **Gate.** The local gate must pass before a release candidate is pushed; CI must pass after.
5. **Approve.** The business owner approves and deploys each release personally.
6. **Constrain.** Standing rules limit what the AI may do: no production access, no pushes to production branches,
   synthetic test data only, no customer messages, no credential handling in chat.

## What the human work is

Deciding what to build and in what order; writing and clarifying the briefs; reviewing changes; running and merging
release candidates; owning the repository and environment; and enforcing the gates. **The specific split of that
work between people is described in [My role](role.md), which is a draft pending confirmation.**

## What this portfolio does not claim

- It does not claim the code was hand-written.
- It does not claim performance figures, user numbers or business results.
- It does not claim AI features in the product — there are none in production.
