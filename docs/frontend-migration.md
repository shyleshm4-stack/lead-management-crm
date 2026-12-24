# Front-end migration

## From

Server-rendered HTML from Apps Script, with jQuery-style scripts and inline styles. Each page fetched everything on
load; nothing was typed; one screen's change regularly broke another.

## To

| Concern | Choice |
|---|---|
| Framework | React 19 with Vite |
| Language | TypeScript in strict mode |
| Styling | Tailwind CSS v4 with shadcn/ui components |
| Server state | TanStack Query (caching, background refresh, optimistic updates) |
| Routing | Feature folders, one route per screen |
| Tests | Playwright browser tests run in the release gate |

## How it was done

- **Screen by screen, never big-bang.** Old and new screens ran side by side; each new screen replaced one old one and
  shipped in its own release candidate.
- **Same API first.** New screens called the existing endpoints. Endpoints were changed only after the screen was live.
- **Server decides, browser displays.** Permissions, masking and scoping stay on the server. The front end hides
  buttons for convenience, never for security.
- **Mobile first.** Most of the sales team works on phones, so every screen was checked at phone width.

## Examples of screens

Lead list and detail, My Tasks (with overdue and due-today lanes), Round Robin pools, attendance, call history,
site-visit check-in, marketing reports with downloads, a statistics dashboard, and admin screens for users, roles and
overrides.

*No screenshots are included in this portfolio.*
