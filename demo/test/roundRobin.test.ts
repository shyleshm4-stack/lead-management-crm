import { describe, expect, it } from 'vitest';
import { pickNext, windowOpen, type Pool, type Window } from '../src/roundRobin.js';
import type { Attendance } from '../src/types.js';

const win: Window = { startMin: 9 * 60, endMin: 18 * 60 + 30, workingDays: [1, 2, 3, 4, 5, 6], utcOffsetMin: 330 };
const at = (local: string) => new Date(local + '+05:30');
const present = (date: string, ...ids: string[]): Attendance[] => ids.map((userId) => ({ userId, date, status: 'present' }));
const pool = (): Pool => ({ project: 'Project Alpha', members: ['A', 'B', 'C'], lastAssigned: null });
const none = () => false;

describe('working window', () => {
  it('is open on a working day inside hours', () => expect(windowOpen(at('2026-03-02T10:00:00'), win)).toBe(true));
  it('is closed at night', () => expect(windowOpen(at('2026-03-02T22:00:00'), win)).toBe(false));
  it('is closed on a non-working day', () => expect(windowOpen(at('2026-03-01T10:00:00'), win)).toBe(false));   // Sunday
});

describe('pickNext', () => {
  it('rotates fairly through present members', () => {
    const p = pool(); const att = present('2026-03-02', 'A', 'B', 'C'); const t = at('2026-03-02T10:00:00');
    const picks = [1, 2, 3, 4].map(() => { const r = pickNext(p, t, win, { attendance: att, isRestricted: none }); return r.ok ? r.userId : r.reason; });
    expect(picks).toEqual(['A', 'B', 'C', 'A']);
  });

  it('skips people who are absent, restricted or excluded', () => {
    const p = pool(); const t = at('2026-03-02T10:00:00');
    const r = pickNext(p, t, win, { attendance: present('2026-03-02', 'A', 'B', 'C'), isRestricted: (u) => u === 'A', exclude: ['B'] });
    expect(r).toEqual({ ok: true, userId: 'C' });
  });

  it('assigns nothing outside the window (the lead waits)', () => {
    const r = pickNext(pool(), at('2026-03-02T23:00:00'), win, { attendance: present('2026-03-02', 'A'), isRestricted: none });
    expect(r).toEqual({ ok: false, reason: 'outside_window' });
  });

  it('reports when nobody can take it', () => {
    const r = pickNext(pool(), at('2026-03-02T10:00:00'), win, { attendance: [], isRestricted: none });
    expect(r).toEqual({ ok: false, reason: 'nobody_eligible' });
  });
});
