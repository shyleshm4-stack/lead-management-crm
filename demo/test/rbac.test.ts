import { describe, expect, it } from 'vitest';
import { permissionsOf, visibleLeads, type Override } from '../src/rbac.js';
import type { Lead, User } from '../src/types.js';

const mk = (id: string, project: string, ownerId: string | null): Lead => ({ id, name: 'Synthetic Buyer', phoneKey: '0000010001', email: null, project,
  source: 'website', createdAt: new Date(0), ownerId, assignedAt: null, status: 'new' });
const leads = [mk('L-1', 'Project Alpha', 'U-EXA'), mk('L-2', 'Project Alpha', 'U-EXB'), mk('L-3', 'Project Beta', null)];
const user = (id: string, role: User['role'], projects: string[]): User => ({ id, name: id, role, projects });

describe('scope', () => {
  it('a super admin sees everything with full numbers', () => {
    const rows = visibleLeads(user('U-ADMIN', 'super_admin', []), [], leads);
    expect(rows.map((r) => r.id)).toEqual(['L-1', 'L-2', 'L-3']);
    expect(rows[0]?.phone).toBe('0000010001');
  });
  it('a sales head sees only their projects, with masked numbers', () => {
    const rows = visibleLeads(user('U-HEAD', 'sales_head', ['Project Alpha']), [], leads);
    expect(rows.map((r) => r.id)).toEqual(['L-1', 'L-2']);
    expect(rows[0]?.phone).toBe('••••••••01');
  });
  it('an executive sees only their own leads', () => {
    expect(visibleLeads(user('U-EXA', 'sales_executive', ['Project Alpha']), [], leads).map((r) => r.id)).toEqual(['L-1']);
  });
});

describe('per-person overrides', () => {
  it('an allow adds one permission to one person', () => {
    const o: Override[] = [{ userId: 'U-MKT', permission: 'reports.export', effect: 'allow', reason: 'campaign reports' }];
    expect(permissionsOf(user('U-MKT', 'marketing', []), o).has('reports.export')).toBe(true);
    expect(permissionsOf(user('U-MKT2', 'marketing', []), o).has('reports.export')).toBe(false);
  });
  it('a deny wins over the role and over an allow', () => {
    const o: Override[] = [
      { userId: 'U-HEAD', permission: 'reports.export', effect: 'allow', reason: 'x' },
      { userId: 'U-HEAD', permission: 'reports.export', effect: 'deny', reason: 'under review' },
    ];
    expect(permissionsOf(user('U-HEAD', 'sales_head', []), o).has('reports.export')).toBe(false);
  });
});
