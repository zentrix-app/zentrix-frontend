import { describe, expect, it } from 'bun:test';
import { buildProfile } from '@/app/api/auth/_lib/profile';
import type { BackendProfileDto } from '@/lib/auth/types';

const PROFILE: BackendProfileDto = {
  id: 1,
  email: 'a@b.co',
  name: 'An',
  email_verified: true,
  status: 'ACTIVE',
  role: 'F1',
  tenant_name: 'Acme Broker',
  is_linked: true
};

describe('buildProfile', () => {
  it('takes the broker name from the backend', () => {
    expect(buildProfile(null, '', PROFILE).brokerName).toBe('Acme Broker');
  });

  it('leaves the broker and the name unknown when the backend does not answer', () => {
    const user = buildProfile(null, '', null);
    expect(user.brokerName).toBeUndefined();
    expect(user.name).toBe('');
  });
});
