# Demo: four core ideas, rebuilt from scratch

Small, pure TypeScript functions that show how the CMS approaches four problems. **This is new code written for the
portfolio, not code from the CMS**, and every record in `data/synthetic.json` is invented.

| File | Idea |
|---|---|
| `src/phone.ts`, `src/intake.ts` | One intake path for every channel: normalise, validate, then *created* / *repeat* / *linked* / *rejected* |
| `src/roundRobin.ts` | Fair rotation among people who are present, inside working hours and not restricted |
| `src/accountability.ts` | Act on a new lead within a deadline, or be restricted; untouched leads move to the next person |
| `src/rbac.ts` | Role baseline + per-person overrides (deny wins), scoping and phone masking |

Design choices: no I/O, no database, no framework. Time is always passed in, so tests control the clock. The deadline
hours are configuration; the values used here are examples.

## Run

Requires Node.js 20 or later.

```bash
npm ci
npm run typecheck
npm test          # 29 tests in 4 files
npm run scenario
```

## Expected scenario output

```
1. Intake (one function for every channel)
   website      Synthetic Buyer 01   -> new enquiry L-001
   ad_form      Synthetic Buyer 02   -> new enquiry L-002
   missed_call  Synthetic Buyer 01   -> repeat of L-001 (not a second enquiry)
   partner      Synthetic Buyer 01   -> new enquiry L-003 for Project Beta, linked to L-001
   website      X                    -> rejected (name is too short; phone needs at least 10 digits; email is not valid; unknown project)

2. Round Robin (present today, within working hours)
   L-001 -> Executive A (synthetic)   (Executive B is on leave)
   L-002 -> Executive C (synthetic)   (Executive B is on leave)

3. L-001 was given to Executive A at 2026-03-02 10:00; A is absent the next day
   2026-03-02 17:00  OK         inside the contact window
   2026-03-02 18:05  RESTRICTED untouched for 8 h   [Executive A restricted]
   2026-03-02 20:05  MOVE       untouched for 10 h  ->  outside working hours - waits   [Executive A restricted]
   2026-03-03 09:05  MOVE       untouched for 23 h  ->  moved to Executive B (synthetic)   [Executive A restricted]
   after the move: Executive A restricted? no; new owner Executive B (synthetic) has until 2026-03-03 17:05

4. The same data seen by three roles
   Admin (synthetic)          sees 3 lead(s): L-001 0000010001, L-002 0000010002, L-003 0000010001
   Executive C (synthetic)    sees 1 lead(s): L-002 ••••••••02
   Marketing (synthetic)      sees 2 lead(s): L-001 ••••••••01, L-002 ••••••••02
```

The move is due at 20:05 but happens outside working hours, so the lead waits until 09:05, then goes to the next
present person (never back to Executive A).
