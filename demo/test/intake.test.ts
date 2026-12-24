import { describe, expect, it } from 'vitest';
import { intake, validate } from '../src/intake.js';
import { maskPhone, phoneKey } from '../src/phone.js';
import type { Lead } from '../src/types.js';

const projects = ['Project Alpha', 'Project Beta'];
const now = new Date('2026-03-02T04:30:00Z');
let n = 0;
const opts = (at = now) => ({ now: at, repeatWindowHours: 48, projects, newId: () => `L-${++n}` });

describe('phone normalisation', () => {
  it('reduces every channel format to one key', () => {
    expect(phoneKey('+91 00000 10001')).toBe('0000010001');
    expect(phoneKey('000-001-0001')).toBe('0000010001');
    expect(phoneKey('12345')).toBeNull();
  });
  it('masks all but the last two digits', () => expect(maskPhone('0000010001')).toBe('••••••••01'));
});

describe('validation', () => {
  it('collects every problem, not just the first', () => {
    expect(validate({ name: 'X', phone: '1', email: 'nope', project: 'Gamma', source: 'website' }, projects)).toHaveLength(4);
  });
});

describe('intake', () => {
  it('creates a new enquiry', () => {
    const r = intake({ name: 'Synthetic Buyer', phone: '0000010001', project: 'Project Alpha', source: 'website' }, [], opts());
    expect(r.kind).toBe('created');
  });

  it('treats the same phone + project within the window as a repeat', () => {
    const first = intake({ name: 'Synthetic Buyer', phone: '0000010001', project: 'Project Alpha', source: 'website' }, [], opts());
    const existing = first.kind === 'created' ? [first.lead] : [];
    const again = intake({ name: 'Synthetic Buyer', phone: '+91 00000 10001', project: 'Project Alpha', source: 'missed_call' }, existing, opts());
    expect(again.kind).toBe('repeat');
  });

  it('after the window the same phone + project is a new enquiry linked to the earlier one', () => {
    const old: Lead = { id: 'L-old', name: 'Synthetic Buyer', phoneKey: '0000010001', email: null, project: 'Project Alpha', source: 'website',
      createdAt: new Date(now.getTime() - 72 * 3_600_000), ownerId: 'U-EXA', assignedAt: null, status: 'contacted' };
    const r = intake({ name: 'Synthetic Buyer', phone: '0000010001', project: 'Project Alpha', source: 'website' }, [old], opts());
    expect(r.kind).toBe('linked');
    expect(old.ownerId).toBe('U-EXA');   // the original owner is never overwritten
  });

  it('the same phone for another project is a separate enquiry linked to the same person', () => {
    const first = intake({ name: 'Synthetic Buyer', phone: '0000010001', project: 'Project Alpha', source: 'website' }, [], opts());
    const existing = first.kind === 'created' ? [first.lead] : [];
    const r = intake({ name: 'Synthetic Buyer', phone: '0000010001', project: 'Project Beta', source: 'partner' }, existing, opts());
    expect(r.kind).toBe('linked');
  });

  it('rejects invalid input before storing anything', () => {
    const r = intake({ name: 'X', phone: '123', project: 'Project Alpha', source: 'website' }, [], opts());
    expect(r.kind).toBe('rejected');
  });
});
