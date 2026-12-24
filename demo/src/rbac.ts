/**
 * Role-based access control with per-person overrides and project scope.
 *
 * Pattern demonstrated:
 *   1. a role gives a baseline set of permissions;
 *   2. an administrator can allow or deny a single permission for a single person (an override), with a reason;
 *      a deny always wins over an allow;
 *   3. data is scoped: a person only sees leads of their projects (and an executive only their own leads);
 *   4. sensitive fields are shaped on the SERVER before they leave it (phone numbers masked unless the person holds
 *      the permission), so the browser never receives what the person may not see.
 */
import { maskPhone } from './phone.js';
import type { Lead, Role, User } from './types.js';

export type Permission = 'leads.view_own' | 'leads.view_project' | 'leads.view_all' | 'leads.update' | 'leads.assign' | 'phone.view_full' | 'reports.view' | 'reports.export';

export const ROLE_PERMISSIONS: Record<Role, readonly Permission[]> = {
  super_admin: ['leads.view_all', 'leads.update', 'leads.assign', 'phone.view_full', 'reports.view', 'reports.export'],
  sales_head: ['leads.view_project', 'leads.update', 'leads.assign', 'reports.view', 'reports.export'],
  crm: ['leads.view_project', 'leads.update', 'reports.view'],
  sales_executive: ['leads.view_own', 'leads.update'],
  marketing: ['leads.view_project', 'reports.view'],
};

export interface Override {
  userId: string;
  permission: Permission;
  effect: 'allow' | 'deny';
  reason: string;
}

export function permissionsOf(user: User, overrides: readonly Override[]): Set<Permission> {
  const set = new Set<Permission>(ROLE_PERMISSIONS[user.role]);
  for (const o of overrides) if (o.userId === user.id && o.effect === 'allow') set.add(o.permission);
  for (const o of overrides) if (o.userId === user.id && o.effect === 'deny') set.delete(o.permission);   // deny wins
  return set;
}

export function canSee(user: User, perms: Set<Permission>, lead: Lead): boolean {
  if (perms.has('leads.view_all')) return true;
  if (perms.has('leads.view_project') && user.projects.includes(lead.project)) return true;
  return perms.has('leads.view_own') && lead.ownerId === user.id;
}

export interface LeadView {
  id: string;
  name: string;
  phone: string;
  project: string;
  status: Lead['status'];
}

/** What the API would return to this user: only visible leads, with phones shaped by permission. */
export function visibleLeads(user: User, overrides: readonly Override[], leads: readonly Lead[]): LeadView[] {
  const perms = permissionsOf(user, overrides);
  return leads.filter((l) => canSee(user, perms, l)).map((l) => ({
    id: l.id, name: l.name, project: l.project, status: l.status,
    phone: perms.has('phone.view_full') ? l.phoneKey : maskPhone(l.phoneKey),
  }));
}
