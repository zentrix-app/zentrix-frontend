import { afterEach, beforeEach, describe, expect, it, mock } from 'bun:test';
import { NextRequest } from 'next/server';
import { POST as kycPost } from '@/app/api/kyc/route';
import { collectNotifications } from '@/app/api/notifications/_lib/aggregate';
import { mapPersistedNotification } from '@/app/api/notifications/_lib/mappers';
import { NotificationKind, type InAppNotification } from '@/features/notifications/types';
import { EMPTY_KYC_FORM } from '@/features/kyc/constants';
import { KycFieldError, KycIdType, KycStatus } from '@/features/kyc/types';
import { kycApplies } from '@/features/kyc/queries';
import { validateKycForm } from '@/features/kyc/validate';
import {
  computeWithdrawLock,
  mergePayoutStatuses,
  toPayoutWallet,
  toWithdrawalRecord
} from '@/features/wallet-center/mappers';
import { toRunningWithdrawals } from '@/features/wallet-center/running-withdrawals';
import {
  ChainType,
  PayoutWalletStatus,
  WithdrawalDtoStatus,
  WithdrawalStatus,
  WithdrawLock,
  type PayoutWalletDto,
  type WithdrawalRecordDto
} from '@/features/wallet-center/types';
import { payoutDetailWireSchema } from '@/features/payout/schema';
import { toPayoutDetail } from '@/features/payout/mappers';
import { rejectForeignRequest } from '@/lib/gateway/request-guard';

const APP = 'https://app.zentrix.cash';
const env = process.env as Record<string, string | undefined>;
const saved = { NODE_ENV: env.NODE_ENV, APP_ORIGIN: env.APP_ORIGIN };
const origFetch = globalThis.fetch;

beforeEach(() => {
  env.NODE_ENV = 'production';
  env.APP_ORIGIN = APP;
});
afterEach(() => {
  globalThis.fetch = origFetch;
  for (const [name, value] of Object.entries(saved)) {
    if (value === undefined) delete env[name];
    else env[name] = value;
  }
});

const PHOTO = new Uint8Array([0xff, 0xd8, 0xff, 0x00, 0x80, 0xfe]);

function upload(path: string, origin: string, headers: Record<string, string> = {}) {
  const body = new FormData();
  body.set('id_front', new File([PHOTO], 'a.jpg', { type: 'image/jpeg' }));
  return new NextRequest(`${APP}${path}`, {
    method: 'POST',
    headers: { origin, ...headers },
    body
  });
}

describe('identity check menu', () => {
  it.each([
    [undefined, false],
    [{ required: false, status: KycStatus.NONE }, false],
    [{ required: true, status: KycStatus.NONE }, true],
    [{ required: false, status: KycStatus.PENDING }, true],
    [{ required: false, status: KycStatus.REJECTED }, true]
  ])('shows for %o: %p', (state, shown) => {
    expect(kycApplies(state)).toBe(shown);
  });
});

describe('KYC upload through the gateway', () => {
  it('forwards the photo bytes and the boundary unchanged', async () => {
    let received: FormData | undefined;
    globalThis.fetch = mock(async (_url: string, init: RequestInit) => {
      received = await new Response(init.body, { headers: init.headers }).formData();
      return Response.json({ success: true, data: {} }, { status: 201 });
    }) as unknown as typeof fetch;
    const res = await kycPost(upload('/api/kyc', APP), { params: Promise.resolve({}) });
    expect(res.status).toBe(201);
    const photo = received?.get('id_front') as File;
    expect(new Uint8Array(await photo.arrayBuffer())).toEqual(PHOTO);
  });

  it('refuses a foreign origin, any other route and an oversized body', () => {
    expect(rejectForeignRequest(upload('/api/kyc', 'https://evil.zentrix.cash'))?.status).toBe(403);
    expect(rejectForeignRequest(upload('/api/wallet/ledger', APP))?.status).toBe(415);
    const huge = upload('/api/kyc', APP, { 'content-length': String(50 * 1024 * 1024) });
    expect(rejectForeignRequest(huge)?.status).toBe(413);
  });
});

describe('validateKycForm', () => {
  const now = new Date(2026, 11, 24);
  const photo = new File([PHOTO], 'a.jpg', { type: 'image/jpeg' });
  const valid = {
    ...EMPTY_KYC_FORM,
    fullName: 'Nguyễn Văn A',
    birthDate: '2008-12-24',
    idNumber: '012345678901',
    idFront: photo,
    idBack: photo,
    selfie: photo
  };

  it('accepts somebody who turns 18 today and refuses one day younger', () => {
    expect(validateKycForm(valid, now)).toEqual({});
    expect(validateKycForm({ ...valid, birthDate: '2008-12-25' }, now)).toEqual({
      birthDate: KycFieldError.UNDERAGE
    });
  });

  it('needs the back photo except for a passport', () => {
    const noBack = { ...valid, idBack: null };
    expect(validateKycForm(noBack, now)).toEqual({ idBack: KycFieldError.REQUIRED });
    expect(validateKycForm({ ...noBack, idType: KycIdType.PASSPORT }, now)).toEqual({});
  });
});

const notice = (kind: string, ref = '') => ({
  id: 'n',
  title: 't',
  message: 'm',
  metadata: { kind, ref }
});

describe('member notices', () => {
  it.each([
    ['CLAWBACK', 'A/1', 'clawback', '/dashboard/trades/A%2F1'],
    ['COMMISSION_RELEASED', '', 'commission', '/dashboard/wallet#ledger'],
    ['PAYOUT_RECEIPT', 'w1', 'withdrawal', '/dashboard/wallet'],
    ['SUPPORT_REPLY', 's1', 'support', '/dashboard/support/s1'],
    ['KYC_REVIEWED', '', 'account', '/dashboard/kyc']
  ])('%s opens its page', (kind, ref, expectedKind, href) => {
    expect(mapPersistedNotification(notice(kind, ref), 'F1')).toMatchObject({
      notice: kind,
      kind: expectedKind,
      href
    });
  });

  it('never sends a trader to the network page', () => {
    const moved = mapPersistedNotification(notice('BRANCH_MOVED'), 'F2');
    expect(moved.kind).toBe(NotificationKind.ACCOUNT);
    expect(moved.href).toBeUndefined();
  });

  it('does not repeat a refund or clawback the inbox already tells', async () => {
    globalThis.fetch = mock(async (input: string) => {
      const url = String(input);
      if (url.includes('/notifications')) {
        return Response.json({
          data: [notice('WITHDRAWAL_FAILED', 'w1'), notice('CLAWBACK', '9')]
        });
      }
      if (url.includes('/withdrawals')) {
        return Response.json({
          data: [
            { id: 'w1', status: 'FAILED' },
            { id: 'w2', status: 'FAILED', failure_reason: 'canceled_by_member' }
          ]
        });
      }
      return Response.json({ data: [{ ticket: 9, type: 'CLAWBACK', rebateUsd: '-1' }] });
    }) as unknown as typeof fetch;
    const out: InAppNotification[] = [];
    await collectNotifications({ headers: {}, tenantId: 't', userId: 'u', role: 'F2' }, out);
    expect(out.map((n) => n.id)).toEqual(['n', 'n', 'wd-w2-FAILED']);
    expect(out[2]?.title).toContain('Bạn đã hủy');
  });
});

const HOUR = 3_600_000;
const wallet = (id: string, over: Partial<PayoutWalletDto> = {}): PayoutWalletDto => ({
  id,
  userId: 'u',
  chainType: ChainType.EVM,
  address: `0x${id}`,
  status: PayoutWalletStatus.ACTIVE,
  isDefault: false,
  verified: true,
  createdAt: '',
  ...over
});

const mine = (amount: string) => ({ amount, state: 'held' });

describe('trade items beside the inbox', () => {
  it('tells one recall once, whatever id the broker gave it, and skips trades that paid nothing', async () => {
    globalThis.fetch = mock(async (input: string) => {
      const url = String(input);
      if (url.includes('/notifications')) return Response.json({ data: [notice('CLAWBACK', '9')] });
      if (url.includes('/withdrawals')) return Response.json({ data: [] });
      return Response.json({
        data: [
          { ticket: 'BROKER-REF-7', type: 'CLAWBACK', rebateUsd: '-20', mine: mine('-6') },
          { ticket: '10', type: 'TRADE', rebateUsd: '100', mine: mine('0') },
          { ticket: '9', type: 'TRADE', rebateUsd: '100', mine: mine('30') }
        ]
      });
    }) as unknown as typeof fetch;
    const out: InAppNotification[] = [];
    await collectNotifications({ headers: {}, tenantId: 't', userId: 'u', role: 'F0' }, out);
    expect(out.map((n) => n.id)).toEqual(['n', 'trade-TRADE-9-held']);
    expect(out[1]?.title).toContain('+30.00');
  });
});

describe('payout wallet cooldown and KYC lock', () => {
  const usableAt = new Date(Date.now() + HOUR).toISOString();
  const fresh = wallet('new', { isDefault: true, usableAt });
  const base = { loadFailed: false, available: 50, agentLinked: true, wallets: [] };

  it('keeps paying to the older address until the new default can be used', () => {
    expect(toPayoutWallet([fresh, wallet('old')])?.id).toBe('old');
    expect(toPayoutWallet([fresh, wallet('old')], Date.now() + 2 * HOUR)?.id).toBe('new');
  });

  it('locks withdrawals when the only wallet is cooling down', () => {
    const payoutWallet = toPayoutWallet([fresh]);
    expect(payoutWallet?.usableAt).toBe(usableAt);
    expect(computeWithdrawLock({ ...base, payoutWallet })).toBe(WithdrawLock.COOLING_DOWN);
  });

  it('locks only while an identity check is required and not approved', () => {
    const lock = (required: boolean, status: KycStatus) =>
      computeWithdrawLock({
        ...base,
        payoutWallet: toPayoutWallet([wallet('a')]),
        kyc: { required, status }
      });
    expect(lock(true, KycStatus.REJECTED)).toBe(WithdrawLock.KYC_REQUIRED);
    expect(lock(true, KycStatus.PENDING)).toBe(WithdrawLock.KYC_PENDING);
    expect(lock(true, KycStatus.APPROVED)).toBeNull();
    expect(lock(false, KycStatus.NONE)).toBeNull();
  });
});

describe('queued and canceled withdrawals', () => {
  const dto = (over: Partial<WithdrawalRecordDto>): WithdrawalRecordDto => ({
    id: 'w1',
    tenantId: 't',
    userId: 'u',
    payoutWalletId: 'p',
    amount: 20,
    fee: 0.2,
    netAmount: 19.8,
    currency: 'USD',
    createdAt: '2026-12-24T00:00:00Z',
    status: WithdrawalDtoStatus.PENDING,
    ...over
  });

  it('shows why a payout waits and when it is tried again', () => {
    const payout = toPayoutDetail(
      payoutDetailWireSchema.parse({
        withdrawal_id: 'w1',
        status: 'QUEUED',
        queue_reason: 'VAULT_FUNDS',
        next_attempt_at: '2026-12-24T01:00:00Z'
      })
    );
    const [running] = toRunningWithdrawals(mergePayoutStatuses([dto({})], [payout]));
    expect(running?.queue).toEqual({
      reason: 'VAULT_FUNDS' as never,
      nextAttemptAt: '2026-12-24T01:00:00Z'
    });
  });

  it('tells a cancellation apart from a failure', () => {
    const record = toWithdrawalRecord(
      dto({ status: WithdrawalDtoStatus.FAILED, failureReason: 'canceled_by_member' }),
      0
    );
    expect(record.status).toBe(WithdrawalStatus.CANCELED);
    expect(record.refundNote).toBeUndefined();
  });
});
