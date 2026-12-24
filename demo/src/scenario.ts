/**
 * Runnable walkthrough (synthetic data): `npm run scenario`
 *
 *   1. five enquiries arrive through different channels -> created / repeat / linked / rejected
 *   2. Round Robin assigns the new ones among the executives present today
 *   3. an executive is absent the next day: 8 h later they are restricted, 2 h after that the untouched lead
 *      moves to the next executive present (never back to them), and their restriction lifts
 *   4. the same lead list seen by three roles (scope + phone masking)
 */
import { readFileSync } from 'node:fs';
import { intake, type IntakeInput } from './intake.js';
import { pickNext, type Pool, type Window } from './roundRobin.js';
import { evaluateLead, moveUntouched, restrictedUsers, type RuleConfig } from './accountability.js';
import { visibleLeads, type Override } from './rbac.js';
import type { Activity, Attendance, Lead, User } from './types.js';

const data = JSON.parse(readFileSync(new URL('../data/synthetic.json', import.meta.url), 'utf8')) as {
  projects: string[]; users: User[]; enquiries: IntakeInput[];
};
const IST = 330;   // business time zone offset in minutes (UTC+05:30)
const at = (iso: string) => new Date(iso + '+05:30');
const fmt = (d: Date) => new Date(d.getTime() + IST * 60_000).toISOString().slice(0, 16).replace('T', ' ');
const name = (id: string | null) => data.users.find((u) => u.id === id)?.name ?? '-';
let seq = 0;
const newId = () => `L-${String(++seq).padStart(3, '0')}`;

/* 1. intake ------------------------------------------------------------------------------------------- */
console.log('1. Intake (one function for every channel)');
const leads: Lead[] = [];
let clock = at('2026-03-02T10:00:00');   // a Monday
for (const e of data.enquiries) {
  const r = intake(e, leads, { now: clock, repeatWindowHours: 48, projects: data.projects, newId });
  if (r.kind === 'created' || r.kind === 'linked') leads.push(r.lead);
  const what = r.kind === 'rejected' ? `rejected (${r.reasons.join('; ')})` : r.kind === 'repeat' ? `repeat of ${r.existing.id} (not a second enquiry)`
    : r.kind === 'linked' ? `new enquiry ${r.lead.id} for ${r.lead.project}, linked to ${r.existing.id}` : `new enquiry ${r.lead.id}`;
  console.log(`   ${e.source.padEnd(12)} ${e.name.padEnd(20)} -> ${what}`);
  clock = new Date(clock.getTime() + 5 * 60_000);
}

/* 2. assignment --------------------------------------------------------------------------------------- */
console.log('\n2. Round Robin (present today, within working hours)');
const win: Window = { startMin: 9 * 60, endMin: 18 * 60 + 30, workingDays: [1, 2, 3, 4, 5, 6], utcOffsetMin: IST };
const pool: Pool = { project: 'Project Alpha', members: ['U-EXA', 'U-EXB', 'U-EXC'], lastAssigned: null };
const attendance: Attendance[] = [
  { userId: 'U-EXA', date: '2026-03-02', status: 'present' }, { userId: 'U-EXB', date: '2026-03-02', status: 'leave' },
  { userId: 'U-EXC', date: '2026-03-02', status: 'present' },
  { userId: 'U-EXA', date: '2026-03-03', status: 'absent' }, { userId: 'U-EXB', date: '2026-03-03', status: 'present' },
  { userId: 'U-EXC', date: '2026-03-03', status: 'present' },
];
const activity: Activity[] = [];
const cfg: RuleConfig = { contactWithinHours: 8, moveAfterHours: 2 };   // example values
const noneRestricted = () => false;
for (const l of leads.filter((x) => x.project === 'Project Alpha')) {
  const p = pickNext(pool, l.createdAt, win, { attendance, isRestricted: noneRestricted });
  if (p.ok) { l.ownerId = p.userId; l.assignedAt = l.createdAt; }
  console.log(`   ${l.id} -> ${p.ok ? name(p.userId) : p.reason}   (Executive B is on leave)`);
}
const watched = leads.find((l) => l.ownerId === 'U-EXA') as Lead;
const other = leads.find((l) => l.ownerId === 'U-EXC');
if (other) activity.push({ leadId: other.id, userId: 'U-EXC', kind: 'call', at: at('2026-03-02T11:00:00') });

/* 3. untouched lead ------------------------------------------------------------------------------------- */
console.log(`\n3. ${watched.id} was given to Executive A at ${fmt(watched.assignedAt as Date)}; A is absent the next day`);
for (const t of ['2026-03-02T17:00:00', '2026-03-02T18:05:00', '2026-03-02T20:05:00', '2026-03-03T09:05:00']) {
  const now = at(t);
  const s = evaluateLead(watched, activity, now, cfg);
  const restricted = restrictedUsers(leads, activity, now, cfg);
  let line = `   ${fmt(now)}  ${s.state.toUpperCase().padEnd(10)} ${s.reason}`;
  if (s.state === 'move') {
    const moved = moveUntouched(leads, activity, now, cfg, new Map([['Project Alpha', pool]]), win, { attendance, isRestricted: (u) => restricted.has(u) && u !== watched.ownerId });
    const m = moved.find((x) => x.leadId === watched.id);
    line += `  ->  ${m?.to ? 'moved to ' + name(m.to) : m?.note}`;
  }
  console.log(line + (restricted.has('U-EXA') ? '   [Executive A restricted]' : ''));
}
const after = restrictedUsers(leads, activity, at('2026-03-03T09:06:00'), cfg);
console.log(`   after the move: Executive A restricted? ${after.has('U-EXA') ? 'yes' : 'no'}; new owner ${name(watched.ownerId)} has until ${fmt(new Date((watched.assignedAt as Date).getTime() + cfg.contactWithinHours * 3_600_000))}`);

/* 4. access control ---------------------------------------------------------------------------------- */
console.log('\n4. The same data seen by three roles');
const overrides: Override[] = [{ userId: 'U-MKT', permission: 'reports.export', effect: 'allow', reason: 'monthly campaign reports' }];
for (const uid of ['U-ADMIN', 'U-EXC', 'U-MKT']) {
  const u = data.users.find((x) => x.id === uid) as User;
  const rows = visibleLeads(u, overrides, leads);
  console.log(`   ${u.name.padEnd(26)} sees ${rows.length} lead(s): ${rows.map((r) => `${r.id} ${r.phone}`).join(', ')}`);
}
