/**
 * Round Robin assignment.
 *
 * Pattern demonstrated: fair rotation through a project's pool, but only among people who can actually work the
 * lead right now. A member is eligible when
 *   - the rotation is inside its working window (e.g. 09:00-18:30, working days only),
 *   - they are marked present today,
 *   - they are not restricted (e.g. overdue work - see accountability.ts),
 *   - they are not explicitly excluded (e.g. the person a lead is being moved away from).
 * Outside the window, nothing is assigned: the caller keeps the lead waiting and tries again later.
 */
import type { Attendance } from './types.js';

export interface Pool {
  project: string;
  /** Member user ids in rotation order. */
  members: string[];
  /** The member who received the previous lead (rotation continues after them). */
  lastAssigned: string | null;
}

export interface Window {
  /** Minutes after midnight, business time zone. */
  startMin: number;
  endMin: number;
  /** 0 = Sunday ... 6 = Saturday. */
  workingDays: number[];
  /** Offset of the business time zone from UTC, in minutes (e.g. +330 for UTC+05:30). */
  utcOffsetMin: number;
}

export interface Eligibility {
  attendance: readonly Attendance[];
  isRestricted: (userId: string) => boolean;
  exclude?: readonly string[];
}

export type PickResult = { ok: true; userId: string } | { ok: false; reason: 'outside_window' | 'nobody_eligible' };

export function localParts(now: Date, offsetMin: number): { date: string; minutes: number; weekday: number } {
  const local = new Date(now.getTime() + offsetMin * 60_000);
  return { date: local.toISOString().slice(0, 10), minutes: local.getUTCHours() * 60 + local.getUTCMinutes(), weekday: local.getUTCDay() };
}

export function windowOpen(now: Date, w: Window): boolean {
  const p = localParts(now, w.utcOffsetMin);
  return w.workingDays.includes(p.weekday) && p.minutes >= w.startMin && p.minutes < w.endMin;
}

export function eligibleMembers(pool: Pool, now: Date, w: Window, e: Eligibility): string[] {
  const today = localParts(now, w.utcOffsetMin).date;
  const present = new Set(e.attendance.filter((a) => a.date === today && a.status === 'present').map((a) => a.userId));
  const excluded = new Set(e.exclude ?? []);
  return pool.members.filter((m) => present.has(m) && !e.isRestricted(m) && !excluded.has(m));
}

/** Picks the next eligible member after `lastAssigned`, and advances the pool. */
export function pickNext(pool: Pool, now: Date, w: Window, e: Eligibility): PickResult {
  if (!windowOpen(now, w)) return { ok: false, reason: 'outside_window' };
  const eligible = new Set(eligibleMembers(pool, now, w, e));
  if (eligible.size === 0) return { ok: false, reason: 'nobody_eligible' };
  const start = pool.lastAssigned ? pool.members.indexOf(pool.lastAssigned) + 1 : 0;
  for (let i = 0; i < pool.members.length; i++) {
    const candidate = pool.members[(start + i) % pool.members.length] as string;
    if (eligible.has(candidate)) {
      pool.lastAssigned = candidate;
      return { ok: true, userId: candidate };
    }
  }
  return { ok: false, reason: 'nobody_eligible' };
}
