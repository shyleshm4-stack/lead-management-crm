/**
 * Domain types for the demonstration.
 *
 * These are deliberately small, generic shapes written for this portfolio. They illustrate the kind of model a
 * real-estate CRM needs (people, projects, enquiries, activity); they are not the production schema.
 */

export type Role = 'super_admin' | 'sales_head' | 'crm' | 'sales_executive' | 'marketing';

export interface User {
  id: string;
  name: string;
  role: Role;
  /** Projects this user works on. Super admins see every project. */
  projects: string[];
}

export type LeadSource = 'website' | 'ad_form' | 'missed_call' | 'walk_in' | 'partner';

export interface Lead {
  id: string;
  name: string;
  /** Normalised phone key (see phone.ts). */
  phoneKey: string;
  email: string | null;
  project: string;
  source: LeadSource;
  createdAt: Date;
  ownerId: string | null;
  assignedAt: Date | null;
  status: 'new' | 'contacted' | 'site_visit' | 'negotiation' | 'booked' | 'lost';
}

/** Something an executive did on a lead. Either kind counts as "acted on it". */
export interface Activity {
  leadId: string;
  userId: string;
  kind: 'call' | 'remark';
  at: Date;
}

export interface Attendance {
  userId: string;
  /** ISO date (YYYY-MM-DD) in the business time zone. */
  date: string;
  status: 'present' | 'absent' | 'leave';
}
