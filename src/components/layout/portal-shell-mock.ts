import type { PersonaTier, ViewPersona } from '@/lib/view-persona';
import { ACTIVE_TENANT } from '@/config/tenant';

export type ShellReferral =
  | { kind: 'own'; code: string; audience: 'f1' | 'f2' }
  | { kind: 'linked'; code: string; since: string }
  | { kind: 'unlinked' }
  // Real code/status not known yet: render nothing rather than a placeholder code
  | { kind: 'none' };

export interface ShellPersona {
  name: string;
  email: string;
  initials: string;
  avatarTone: 1 | 2 | 3 | 4 | 5;
  tier: PersonaTier;
  referral: ShellReferral;
  tenantId: string;
  tenantUserId: string;
}

export const SHELL_PERSONAS: Record<ViewPersona, ShellPersona> = {
  f0: {
    name: 'Nguyễn Văn Minh',
    email: 'minh.nguyen@gmail.com',
    initials: 'MN',
    avatarTone: 1,
    tier: 'F0',
    referral: { kind: 'own', code: 'MINH888', audience: 'f1' },
    tenantId: ACTIVE_TENANT.id,
    tenantUserId: '10000000-0000-0000-0000-000000000001'
  },
  f1: {
    name: 'Trần Thị Lan',
    email: 'lan.tran@gmail.com',
    initials: 'TL',
    avatarTone: 2,
    tier: 'F1',
    referral: { kind: 'own', code: 'LAN2025', audience: 'f2' },
    tenantId: ACTIVE_TENANT.id,
    tenantUserId: '10000000-0000-0000-0000-000000000002'
  },
  f2: {
    name: 'Lê Văn Hùng',
    email: 'hung.le@gmail.com',
    initials: 'VH',
    avatarTone: 3,
    tier: 'F2',
    referral: { kind: 'linked', code: 'LAN2025', since: '05/10/2026 10:00' },
    tenantId: ACTIVE_TENANT.id,
    tenantUserId: '10000000-0000-0000-0000-000000000003'
  },
  'f2-unlinked': {
    name: 'Đỗ Minh Khoa',
    email: 'khoa.do@gmail.com',
    initials: 'MK',
    avatarTone: 4,
    tier: 'F2',
    referral: { kind: 'unlinked' },
    tenantId: ACTIVE_TENANT.id,
    tenantUserId: '10000000-0000-0000-0000-000000000004'
  }
};
