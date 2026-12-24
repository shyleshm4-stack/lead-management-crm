/**
 * Accountability for untouched new leads.
 *
 * Pattern demonstrated: a deterministic, explainable rule engine. Given the leads, the activity log and a clock,
 * it says - for each lead - what should happen, and why. Nothing here is random or model-based, so every outcome
 * can be reproduced and audited.
 *
 *   assigned ─── contactWithin hours ───► still untouched? → owner RESTRICTED (task overdue)
 *            ─── + moveAfter hours ─────► still untouched? → lead MOVED to the next eligible pool member
 *
 *   - "acted on it" = a call or a saved remark by anyone, after the lead was assigned to its current owner;
 *   - acting late, before the move happens, keeps the lead with its owner;
 *   - the move never returns the lead to the same person, and waits when nobody can take it;
 *   - once moved, the task leaves with the lead, so the previous owner is no longer restricted for it.
 *
 * The hours are configuration. The scenario and tests use 8 h + 2 h as example values.
 */
import type { Activity, Lead } from './types.js';
import { pickNext, type Eligibility, type Pool, type Window } from './roundRobin.js';

export interface RuleConfig {
  contactWithinHours: number;
  moveAfterHours: number;
}

export type LeadState =
  | { state: 'ok'; reason: string }
  | { state: 'restricted'; reason: string; dueAt: Date }
  | { state: 'move'; reason: string };

const H = 3_600_000;

export function actedOn(lead: Lead, activity: readonly Activity[]): boolean {
  if (!lead.assignedAt) return false;
  const since = lead.assignedAt.getTime();
  return activity.some((a) => a.leadId === lead.id && a.at.getTime() >= since);
}

export function evaluateLead(lead: Lead, activity: readonly Activity[], now: Date, cfg: RuleConfig): LeadState {
  if (!lead.ownerId || !lead.assignedAt) return { state: 'ok', reason: 'not assigned' };
  if (lead.status === 'lost' || lead.status === 'booked') return { state: 'ok', reason: 'closed' };
  if (actedOn(lead, activity)) return { state: 'ok', reason: 'called or remarked since assignment' };
  const age = now.getTime() - lead.assignedAt.getTime();
  const dueAt = new Date(lead.assignedAt.getTime() + cfg.contactWithinHours * H);
  if (age < cfg.contactWithinHours * H) return { state: 'ok', reason: 'inside the contact window' };
  if (age < (cfg.contactWithinHours + cfg.moveAfterHours) * H) return { state: 'restricted', reason: `untouched for ${Math.floor(age / H)} h`, dueAt };
  return { state: 'move', reason: `untouched for ${Math.floor(age / H)} h` };
}

/** Users who currently owe overdue work (used as "restricted" by assignment). */
export function restrictedUsers(leads: readonly Lead[], activity: readonly Activity[], now: Date, cfg: RuleConfig): Set<string> {
  const out = new Set<string>();
  for (const l of leads) {
    const s = evaluateLead(l, activity, now, cfg);
    if ((s.state === 'restricted' || s.state === 'move') && l.ownerId) out.add(l.ownerId);
  }
  return out;
}

export interface MoveOutcome {
  leadId: string;
  from: string;
  to: string | null;
  note: string;
}

/**
 * Applies the "move" step. Leads that are due to move are offered to the pool, excluding their current owner.
 * Mutates the leads it moves (new owner, fresh assignment time) and returns what happened.
 */
export function moveUntouched(
  leads: Lead[], activity: readonly Activity[], now: Date, cfg: RuleConfig,
  pools: Map<string, Pool>, w: Window, base: Omit<Eligibility, 'exclude'>,
): MoveOutcome[] {
  const out: MoveOutcome[] = [];
  for (const lead of leads) {
    if (evaluateLead(lead, activity, now, cfg).state !== 'move' || !lead.ownerId) continue;
    const pool = pools.get(lead.project);
    const from = lead.ownerId;
    if (!pool) { out.push({ leadId: lead.id, from, to: null, note: 'no pool for this project - waits' }); continue; }
    const pick = pickNext(pool, now, w, { ...base, exclude: [from] });
    if (!pick.ok) { out.push({ leadId: lead.id, from, to: null, note: pick.reason === 'outside_window' ? 'outside working hours - waits' : 'nobody eligible - waits, managers alerted' }); continue; }
    lead.ownerId = pick.userId;
    lead.assignedAt = now;
    out.push({ leadId: lead.id, from, to: pick.userId, note: 'moved; new owner gets a fresh window' });
  }
  return out;
}
