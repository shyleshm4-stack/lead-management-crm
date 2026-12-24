import { describe, expect, it } from 'vitest';
import { evaluateLead, moveUntouched, restrictedUsers, type RuleConfig } from '../src/accountability.js';
import type { Pool, Window } from '../src/roundRobin.js';
import type { Activity, Attendance, Lead } from '../src/types.js';

const cfg: RuleConfig = { contactWithinHours: 8, moveAfterHours: 2 };   // example values
const win: Window = { startMin: 9 * 60, endMin: 18 * 60 + 30, workingDays: [1, 2, 3, 4, 5, 6], utcOffsetMin: 330 };
const at = (local: string) => new Date(local + '+05:30');
const lead = (over: Partial<Lead> = {}): Lead => ({ id: 'L-1', name: 'Synthetic Buyer', phoneKey: '0000010001', email: null, project: 'Project Alpha',
  source: 'website', createdAt: at('2026-03-02T10:00:00'), ownerId: 'A', assignedAt: at('2026-03-02T10:00:00'), status: 'new', ...over });
const present = (date: string, ...ids: string[]): Attendance[] => ids.map((userId) => ({ userId, date, status: 'present' }));

describe('evaluateLead', () => {
  it('is fine inside the contact window', () => expect(evaluateLead(lead(), [], at('2026-03-02T17:59:00'), cfg).state).toBe('ok'));
  it('restricts the owner once the window passes untouched', () => expect(evaluateLead(lead(), [], at('2026-03-02T18:01:00'), cfg).state).toBe('restricted'));
  it('is due to move 2 hours later', () => expect(evaluateLead(lead(), [], at('2026-03-02T20:01:00'), cfg).state).toBe('move'));

  it('a call or a remark after assignment clears it - even a late one', () => {
    const late: Activity[] = [{ leadId: 'L-1', userId: 'A', kind: 'remark', at: at('2026-03-03T08:00:00') }];
    expect(evaluateLead(lead(), late, at('2026-03-03T09:00:00'), cfg).state).toBe('ok');
  });

  it('activity from before the assignment does not count', () => {
    const old: Activity[] = [{ leadId: 'L-1', userId: 'X', kind: 'call', at: at('2026-03-01T10:00:00') }];
    expect(evaluateLead(lead(), old, at('2026-03-02T19:00:00'), cfg).state).toBe('restricted');
  });

  it('closed leads are never moved', () => expect(evaluateLead(lead({ status: 'lost' }), [], at('2026-03-04T10:00:00'), cfg).state).toBe('ok'));
});

describe('moveUntouched', () => {
  const pools = () => new Map<string, Pool>([['Project Alpha', { project: 'Project Alpha', members: ['A', 'B', 'C'], lastAssigned: 'A' }]]);

  it('waits at night, then moves to the next present member - never back to the owner', () => {
    const leads = [lead()]; const p = pools();
    const night = moveUntouched(leads, [], at('2026-03-03T00:30:00'), cfg, p, win, { attendance: present('2026-03-03', 'A', 'B', 'C'), isRestricted: () => false });
    expect(night[0]?.to).toBeNull();
    const morning = moveUntouched(leads, [], at('2026-03-03T09:05:00'), cfg, p, win, { attendance: present('2026-03-03', 'B', 'C'), isRestricted: () => false });
    expect(morning[0]?.to).toBe('B');
    expect(leads[0]?.ownerId).toBe('B');
  });

  it('after the move the previous owner is no longer restricted, and the new owner has a fresh window', () => {
    const leads = [lead()]; const now = at('2026-03-03T09:05:00');
    expect(restrictedUsers(leads, [], now, cfg).has('A')).toBe(true);
    moveUntouched(leads, [], now, cfg, pools(), win, { attendance: present('2026-03-03', 'C'), isRestricted: () => false });
    expect(restrictedUsers(leads, [], now, cfg).has('A')).toBe(false);
    expect(evaluateLead(leads[0] as Lead, [], now, cfg).state).toBe('ok');
  });

  it('waits when nobody is present', () => {
    const out = moveUntouched([lead()], [], at('2026-03-03T10:00:00'), cfg, pools(), win, { attendance: [], isRestricted: () => false });
    expect(out[0]?.note).toMatch(/nobody eligible/);
  });
});
