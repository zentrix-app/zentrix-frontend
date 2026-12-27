import React from 'react';
import { afterEach, describe, expect, it, mock } from 'bun:test';
import { renderToStaticMarkup } from 'react-dom/server';
import { MutationObserver, QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ApiError } from '@/lib/services/api-error';
import { QUERY_KEYS, walletKeys } from '@/lib/query-keys';
import { cashflowErrorKind, shouldRetryCashflow } from '@/features/cashflow-agent/errors';
import { CashflowErrorKind } from '@/features/cashflow-agent/enums';
import {
  computeWithdrawLock,
  toLimitsState,
  mapWithdrawalStatus,
  toWithdrawalRecord
} from '@/features/wallet-center/mappers';
import {
  findPayoutsToPoll,
  findRunningWithdrawals,
  toRunningWithdrawals
} from '@/features/wallet-center/running-withdrawals';
import { createWithdrawAttemptKey } from '@/features/wallet-center/withdraw-attempt-key';
import {
  submitWithdrawAttempt,
  WithdrawOutcomeEnum
} from '@/features/wallet-center/withdraw-submission';
import { mapWithdrawRequestError } from '@/features/wallet-center/withdraw-errors';
import { WITHDRAWAL_COPY } from '@/app/api/notifications/_lib/withdrawal-copy';
import { mapWithdrawal } from '@/app/api/notifications/_lib/mappers';
import { echoTranslator } from '../helpers/element-tree';

mock.module('next-intl', () => ({ useTranslations: echoTranslator }));
mock.module('next/dynamic', () => ({ default: () => () => null }));

const wallet = await import('@/features/wallet-center');
const {
  AutoWithdrawSection,
  LimitsState,
  RunningWithdrawalCard,
  WalletAccountStatus,
  WithdrawForm,
  WithdrawLock,
  WithdrawalDtoStatus,
  WithdrawalHistory,
  WithdrawalSource,
  WithdrawalStatus,
  createWithdrawalMutation,
  formatLimit,
  needsApproval,
  walletService
} = wallet;

const WALLET = { id: 'pw-1', address: `0x${'ab'.repeat(20)}`, verified: true };
const LIMITS = { minAmount: 10, maxAmount: 1000, approvalThreshold: 100, networkFee: 0.2 };
const originalFetch = globalThis.fetch;

function respond(data: unknown, status = 200) {
  globalThis.fetch = mock(async () =>
    Response.json({ success: status < 400, data, message: 'x' }, { status })
  ) as unknown as typeof fetch;
}

const approvalRow = {
  id: 'a1b2c3d4-0000-4000-8000-0000c1f90ae7',
  tenantId: 't',
  userId: 'u',
  payoutWalletId: 'pw-1',
  amount: 150,
  fee: 0.2,
  netAmount: 149.8,
  currency: 'USD',
  status: WithdrawalDtoStatus.PENDING_APPROVAL,
  source: WithdrawalSource.AUTO,
  createdAt: '2026-12-22T10:00:00Z'
};

function withClient(node: React.ReactNode, client = new QueryClient()): string {
  return renderToStaticMarkup(<QueryClientProvider client={client}>{node}</QueryClientProvider>);
}

function renderForm(
  initialAmount: number,
  lock: typeof WithdrawLock.FROZEN | null = null,
  extra: Partial<React.ComponentProps<typeof WithdrawForm>> = {}
) {
  return withClient(
    <WithdrawForm
      available={5000}
      config={LIMITS}
      payoutWallet={WALLET}
      lock={lock}
      initialAmount={initialAmount}
      {...extra}
    />
  );
}

afterEach(() => {
  globalThis.fetch = originalFetch;
});

describe('withdrawal limits', () => {
  it('reads decimal strings and turns threshold 0 into "no approval"', async () => {
    respond({ min_amount: '10', max_amount: '1234.56', approval_threshold: '0', fee: '0.2' });
    expect(await walletService.getWithdrawalLimits()).toEqual({
      minAmount: 10,
      maxAmount: 1234.56,
      approvalThreshold: undefined,
      autoApproveRemaining: undefined,
      networkFee: 0.2
    });
  });

  it('rejects a partial answer so the form keeps its defaults', async () => {
    respond({ min_amount: '10', max_amount: null, approval_threshold: '100', fee: '0.2' });
    await expect(walletService.getWithdrawalLimits()).rejects.toThrow();
  });

  it('needs approval strictly above the threshold', () => {
    const perTotal = { approvalThreshold: 100 };
    expect([99, 100, 100.01].map((n) => needsApproval(n, perTotal))).toEqual([false, false, true]);
    expect(needsApproval(1_000_000, {})).toBe(false);
    expect([formatLimit(1000), formatLimit(1234.56)]).toEqual(['1,000', '1,234.56']);
  });

  it('warns before submit only when the amount will wait for approval', () => {
    expect(renderForm(100.5)).toContain('walletCenter.form.approvalNotice');
    expect(renderForm(100)).not.toContain('walletCenter.form.approvalNotice');
    const overMax = renderForm(1500);
    expect(overMax).toContain('walletCenter.form.errorLimit{&quot;max&quot;:&quot;1,000&quot;}');
    expect(overMax).not.toContain('walletCenter.form.approvalNotice');
  });
});

describe('24-hour approval total', () => {
  const base = { min_amount: '10', max_amount: '1000', approval_threshold: '100', fee: '0.2' };

  it('reads what is left, null as approval off, and a missing field as unknown', async () => {
    respond({ ...base, auto_approve_remaining: '40' });
    expect(await walletService.getWithdrawalLimits()).toMatchObject({
      approvalThreshold: 100,
      autoApproveRemaining: 40
    });
    respond({ ...base, auto_approve_remaining: null });
    const off = await walletService.getWithdrawalLimits();
    expect(needsApproval(1000, off)).toBe(false);
    respond(base);
    const older = await walletService.getWithdrawalLimits();
    expect([needsApproval(100, older), needsApproval(101, older)]).toEqual([false, true]);
  });

  it('explains the total strictly above what is left, including when nothing is left', () => {
    const render = (amount: number, autoApproveRemaining: number) =>
      renderForm(amount, null, { config: { ...LIMITS, autoApproveRemaining } });
    expect(render(40, 40)).not.toContain('approvalNotice');
    expect(render(40.01, 40)).toContain(
      'walletCenter.form.approvalNoticeDaily{&quot;threshold&quot;:&quot;100&quot;,&quot;remaining&quot;:&quot;40&quot;}'
    );
    expect(render(10, 0)).toContain('walletCenter.form.approvalNoticeDaily');
  });
});

describe('unknown limits', () => {
  it('promises a processing time only when the limits are known', () => {
    expect(renderForm(50)).toContain('walletCenter.form.note');
    const loading = renderForm(50, null, { limitsState: LimitsState.LOADING });
    expect(loading).toContain('walletCenter.form.limitsLoading');
    expect(loading).not.toContain('walletCenter.form.note');
    const failed = renderForm(50, null, {
      limitsState: LimitsState.FAILED,
      onRetryLimits: () => undefined
    });
    expect(failed).toContain('walletCenter.form.limitsUnknown');
    expect(failed).toContain('walletCenter.form.limitsRetry');
    expect(failed).not.toContain('walletCenter.form.note');
  });

  it('keeps loaded limits when a refresh fails', () => {
    expect(toLimitsState({ isError: false })).toBe(LimitsState.LOADING);
    expect(toLimitsState({ isError: true })).toBe(LimitsState.FAILED);
    expect(toLimitsState({ data: LIMITS, isError: true })).toBe(LimitsState.READY);
  });
});

describe('withdraw attempts', () => {
  function attempt(status: string | null) {
    let keys = 0;
    const attemptKey = createWithdrawAttemptKey(() => `key-${++keys}`);
    const used: string[] = [];
    const submit = () =>
      submitWithdrawAttempt({
        amount: 50,
        walletId: 'pw-1',
        attemptKey,
        create: async (key) => {
          used.push(key);
          if (status === null) throw new Error('timeout');
          return { status } as Awaited<ReturnType<typeof walletService.createWithdrawal>>;
        }
      });
    return { submit, used };
  }

  it('reports a replayed FAILED row as refunded and starts over with a new key', async () => {
    const { submit, used } = attempt(WithdrawalDtoStatus.FAILED);
    expect(await submit()).toBe(WithdrawOutcomeEnum.REFUNDED);
    await submit();
    expect(used).toEqual(['key-1', 'key-2']);
  });

  it('keeps the key after an unknown outcome and names the other outcomes', async () => {
    const { submit, used } = attempt(null);
    await expect(submit()).rejects.toThrow('timeout');
    await expect(submit()).rejects.toThrow('timeout');
    expect(used).toEqual(['key-1', 'key-1']);
    expect(await attempt(WithdrawalDtoStatus.PENDING_APPROVAL).submit()).toBe(
      WithdrawOutcomeEnum.AWAITING_APPROVAL
    );
    expect(await attempt(WithdrawalDtoStatus.REQUESTED).submit()).toBe(WithdrawOutcomeEnum.CREATED);
  });

  it.each([200, 502])('refreshes balance, limits and history after status %s', async (status) => {
    respond({ id: 'w-1', status: 'REQUESTED', amount: '50', fee: '0.2' }, status);
    const client = new QueryClient();
    const keys = [
      walletKeys.balances('t', 'u'),
      walletKeys.limits('t'),
      walletKeys.withdrawals('t', 'u', 1)
    ];
    for (const key of keys) client.setQueryData(key, {});
    const observer = new MutationObserver(client, createWithdrawalMutation(client));
    await observer
      .mutate({ tenantId: 't', tenantUserId: 'u', amount: 50, idempotencyKey: 'k' })
      .catch(() => undefined);
    expect(keys.map((key) => client.getQueryState(key)?.isInvalidated)).toEqual([true, true, true]);
  });
});

describe('PENDING_APPROVAL withdrawals', () => {
  it('counts as running but never asks payout-svc', () => {
    expect(findRunningWithdrawals([approvalRow])).toEqual([approvalRow]);
    expect(findPayoutsToPoll([approvalRow])).toEqual([]);
    expect(mapWithdrawalStatus(approvalRow)).toBe(WithdrawalStatus.PENDING_APPROVAL);
  });

  it('polls an older payout and shows both when a newer one awaits approval', () => {
    const paying = { ...approvalRow, id: 'older', status: WithdrawalDtoStatus.PENDING };
    const rows = [approvalRow, { ...approvalRow, status: WithdrawalDtoStatus.CONFIRMED }, paying];
    expect(findPayoutsToPoll(rows)).toEqual([paying.id]);
    expect(toRunningWithdrawals(rows).map((w) => w.awaitingApproval)).toEqual([true, false]);
  });

  it('shows the waiting state in the running card, the history and notifications', () => {
    const [running] = toRunningWithdrawals([approvalRow]);
    if (!running) throw new Error('expected a running withdrawal');
    const card = renderToStaticMarkup(
      <QueryClientProvider client={new QueryClient()}>
        <RunningWithdrawalCard withdrawal={running} />
      </QueryClientProvider>
    );
    expect(card).toContain('walletCenter.running.statusApproval');
    expect(card).toContain('walletCenter.running.approvalHint');

    const history = renderToStaticMarkup(
      <WithdrawalHistory rows={[toWithdrawalRecord(approvalRow, 0)]} />
    );
    expect(history).toContain('walletCenter.history.status.pendingApproval');
    expect(history).toContain('walletCenter.history.auto');

    const notice = mapWithdrawal({ id: '1', status: 'PENDING_APPROVAL', amount: 150 });
    expect(notice.title).toBe(WITHDRAWAL_COPY.PENDING_APPROVAL.title('150.00', 'USDT'));
  });
});

describe('frozen wallet', () => {
  it('locks the form with its own reason, before the negative balance one', () => {
    const lock = computeWithdrawLock({
      loadFailed: false,
      walletStatus: WalletAccountStatus.FROZEN,
      available: -5,
      payoutWallet: WALLET,
      wallets: [],
      agentLinked: true
    });
    expect(lock).toBe(WithdrawLock.FROZEN);
    expect(renderForm(50, WithdrawLock.FROZEN)).toContain('walletCenter.form.lock.frozen');
  });

  it('explains backend rejections', () => {
    const key = (message: string) => mapWithdrawRequestError(new Error(message))?.key;
    expect(key('wallet account is frozen')).toBe('errorFrozen');
    expect(key('withdrawals are temporarily disabled')).toBe('errorDisabled');
    expect(key('something else')).toBeUndefined();
  });
});

describe('auto-withdraw section', () => {
  function renderSection(config: Record<string, unknown>): string {
    const client = new QueryClient();
    client.setQueryData(walletKeys.autoWithdraw('t', 'u'), { threshold: 100, ...config });
    return withClient(
      <AutoWithdrawSection payoutWallet={WALLET} tenantId='t' tenantUserId='u' />,
      client
    );
  }

  it('is disabled with an explanation when switched off', () => {
    const html = renderSection({ enabled: true, available: false });
    expect(html).toContain('walletCenter.autoWithdraw.unavailable');
    expect(html).not.toContain('walletCenter.autoWithdraw.active');
    expect(html).toContain('disabled=""');
  });

  it('shows the last error and stays usable', () => {
    const html = renderSection({
      enabled: true,
      available: true,
      lastError: 'wallet account is frozen'
    });
    expect(html).toContain('walletCenter.autoWithdraw.lastError');
    expect(html).toContain('walletCenter.form.errorFrozen');
    expect(html).not.toContain('disabled=""');
  });
});

describe('AI cashflow errors', () => {
  const error = (statusCode: number, message = 'x') => new ApiError({ message, statusCode });

  it('says "turned off" only for the flag', () => {
    expect(cashflowErrorKind(error(403, 'AI cashflow is turned off'))).toBe(
      CashflowErrorKind.DISABLED
    );
    expect(cashflowErrorKind(error(403, 'active account not found'))).toBe(
      CashflowErrorKind.GENERIC
    );
    expect(cashflowErrorKind(error(429))).toBe(CashflowErrorKind.RATE_LIMITED);
    expect(cashflowErrorKind(error(500))).toBe(CashflowErrorKind.GENERIC);
  });

  it('retries failures but not refusals', () => {
    expect([403, 429, 500].map((code) => shouldRetryCashflow(0, error(code)))).toEqual([
      false,
      false,
      true
    ]);
    expect(shouldRetryCashflow(3, error(500))).toBe(false);
  });

  it('keeps one briefing per language', () => {
    const key = (locale: string) => QUERY_KEYS.ai.briefing('F1', '30d', locale, 't', 'u');
    expect(key('vi')).not.toEqual(key('en'));
  });
});
