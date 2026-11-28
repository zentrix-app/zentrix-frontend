import { afterEach, describe, expect, it, mock } from 'bun:test';
import { networkService } from '@/features/network/service';
import {
  LinkReferralErrorEnum,
  mapLinkReferralError,
  normalizeReferralCode,
  syncProfileAfterLink
} from '@/features/home/link-referral';

const TENANT = '00000000-0000-0000-0000-000000005101';
const USER = '2b7c1e4a-1111-4222-8333-444455556666';

// Shape the BFF proxy returns when wallet-svc answers 400 with err.Error() as message
const bffError = (message: string, status = 400) =>
  new Response(JSON.stringify({ success: false, error: { message, status } }), {
    status,
    headers: { 'Content-Type': 'application/json' }
  });

describe('LinkAgentCard referral linking', () => {
  const origFetch = globalThis.fetch;

  afterEach(() => {
    globalThis.fetch = origFetch;
  });

  it('posts the snake_case payload to /api/wallet/tree/link', async () => {
    let captured: { url: string; body: unknown; method?: string } | null = null;
    globalThis.fetch = mock(async (input: string | URL | Request, init?: RequestInit) => {
      captured = {
        url: input.toString(),
        body: JSON.parse(String(init?.body)),
        method: init?.method
      };
      return new Response(
        JSON.stringify({
          success: true,
          data: { id: USER, role: 'F2', linked_at: 'x' }
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      );
    }) as unknown as typeof fetch;

    await networkService.linkReferral({
      tenantId: TENANT,
      tenantUserId: USER,
      referralCode: normalizeReferralCode('  zxab12 ')
    });

    expect(captured!.url).toContain('/api/wallet/tree/link');
    expect(captured!.method).toBe('POST');
    expect(captured!.body).toEqual({
      tenant_id: TENANT,
      tenant_user_id: USER,
      referral_code: 'ZXAB12'
    });
  });

  const cases: [string, LinkReferralErrorEnum][] = [
    ['referral code does not exist', LinkReferralErrorEnum.NOT_FOUND],
    ['cannot change upline: user already linked in tree', LinkReferralErrorEnum.ALREADY_LINKED],
    ['cannot link to self', LinkReferralErrorEnum.SELF],
    ['cannot link to a downline in the tree', LinkReferralErrorEnum.DOWNLINE],
    ['F2 has no referral code and cannot have downlines', LinkReferralErrorEnum.TRADER_CODE],
    ['access denied: you do not own this tenant account', LinkReferralErrorEnum.GENERIC]
  ];

  for (const [message, expected] of cases) {
    it(`maps backend "${message}" to ${expected}`, async () => {
      globalThis.fetch = mock(async () => bffError(message)) as unknown as typeof fetch;
      const err = await networkService
        .linkReferral({
          tenantId: TENANT,
          tenantUserId: USER,
          referralCode: 'X'
        })
        .then(() => null)
        .catch((e: unknown) => e);
      expect(err).not.toBeNull();
      expect(mapLinkReferralError(err)).toBe(expected);
    });
  }

  it('treats network failures as a generic error', () => {
    expect(mapLinkReferralError(new TypeError('Failed to fetch'))).toBe(
      LinkReferralErrorEnum.GENERIC
    );
  });
});

describe('syncProfileAfterLink', () => {
  it('reloads the referral status before re-rendering the server view', async () => {
    const order: string[] = [];
    const refreshUser = mock(async (options: { referral: boolean }) => {
      order.push(`user:${options.referral}`);
    });
    await syncProfileAfterLink({ refreshUser, refreshRoute: () => order.push('route') });
    expect(order).toEqual(['user:true', 'route']);
  });
});
