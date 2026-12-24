/**
 * Lead intake: validate, normalise, then decide whether this is a new enquiry or a repeat.
 *
 * Pattern demonstrated:
 *   - every channel (web form, ad form, missed call, walk-in, partner) goes through ONE intake function;
 *   - input is validated before anything is stored;
 *   - a repeat from the same phone for the same project inside a time window is recorded as a repeat, not as a
 *     second enquiry (so two people are not chasing the same customer);
 *   - the same phone for a DIFFERENT project is a new enquiry linked to the existing person, and the original
 *     owner of the first enquiry is never overwritten.
 */
import { phoneKey } from './phone.js';
import type { Lead, LeadSource } from './types.js';

export interface IntakeInput {
  name: string;
  phone: string;
  email?: string;
  project: string;
  source: LeadSource;
}

export type IntakeResult =
  | { kind: 'created'; lead: Lead }
  | { kind: 'repeat'; existing: Lead }
  | { kind: 'linked'; lead: Lead; existing: Lead }
  | { kind: 'rejected'; reasons: string[] };

export interface IntakeOptions {
  now: Date;
  /** Hours within which the same phone + project counts as a repeat. */
  repeatWindowHours: number;
  /** Known projects; anything else is rejected. */
  projects: readonly string[];
  newId: () => string;
}

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function validate(input: IntakeInput, projects: readonly string[]): string[] {
  const reasons: string[] = [];
  if (input.name.trim().length < 2) reasons.push('name is too short');
  if (!phoneKey(input.phone)) reasons.push('phone needs at least 10 digits');
  if (input.email !== undefined && input.email !== '' && !EMAIL.test(input.email)) reasons.push('email is not valid');
  if (!projects.includes(input.project)) reasons.push('unknown project');
  return reasons;
}

export function intake(input: IntakeInput, existing: readonly Lead[], opts: IntakeOptions): IntakeResult {
  const reasons = validate(input, opts.projects);
  if (reasons.length > 0) return { kind: 'rejected', reasons };
  const key = phoneKey(input.phone) as string;   // validated above

  const samePerson = existing.filter((l) => l.phoneKey === key);
  const windowMs = opts.repeatWindowHours * 3_600_000;
  const recentSameProject = samePerson.find((l) => l.project === input.project && opts.now.getTime() - l.createdAt.getTime() < windowMs);
  if (recentSameProject) return { kind: 'repeat', existing: recentSameProject };

  const lead: Lead = {
    id: opts.newId(),
    name: input.name.trim(),
    phoneKey: key,
    email: input.email ? input.email.trim().toLowerCase() : null,
    project: input.project,
    source: input.source,
    createdAt: opts.now,
    ownerId: null,
    assignedAt: null,
    status: 'new',
  };
  const earlier = samePerson[0];
  return earlier ? { kind: 'linked', lead, existing: earlier } : { kind: 'created', lead };
}
