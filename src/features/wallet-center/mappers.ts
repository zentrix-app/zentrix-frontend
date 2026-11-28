import {
  CONFIRMATIONS_AFTER_BROADCAST,
  CONFIRMATIONS_BEFORE_BROADCAST,
  CONFIRMATIONS_REQUIRED,
  WALLET_DISPLAY_LOCALE
} from './constants';
import { formatWithdrawalCode } from './format';
import {
  WithdrawLock,
  WithdrawalDtoStatus,
  WithdrawalStatus,
  WithdrawalStepKey,
  WithdrawalStepState,
  type PayoutWallet,
  type PayoutWalletDto,
  type RunningWithdrawal,
  type WalletBalanceDto,
  type WalletBalances,
  type WithdrawalRecord,
  type WithdrawalRecordDto,
  type WithdrawalStep
} from './types';

const HISTORY_STATUS_MAP: ReadonlyMap<WithdrawalDtoStatus | undefined, WithdrawalStatus> = new Map([
  [WithdrawalDtoStatus.CONFIRMED, WithdrawalStatus.SUCCESS],
  [WithdrawalDtoStatus.FAILED, WithdrawalStatus.FAILED_REFUNDED]
]);

const RUNNING_STATUSES: ReadonlySet<WithdrawalDtoStatus | undefined> = new Set([
  WithdrawalDtoStatus.REQUESTED,
  WithdrawalDtoStatus.BROADCAST,
  WithdrawalDtoStatus.PENDING,
  WithdrawalDtoStatus.NEEDS_REVIEW
]);

const dateTimeFormatter = new Intl.DateTimeFormat(WALLET_DISPLAY_LOCALE, {
  dateStyle: 'short',
  timeStyle: 'short'
});
const timeFormatter = new Intl.DateTimeFormat(WALLET_DISPLAY_LOCALE, { timeStyle: 'short' });

export function toWalletBalances(dto: WalletBalanceDto | undefined): WalletBalances {
  return {
    available: dto?.availableBalance ?? 0,
    processing: dto?.pendingBalance ?? 0,
    withdrawn: dto?.totalWithdrawn ?? 0
  };
}

export function toPayoutWallet(dtos: PayoutWalletDto[] | undefined): PayoutWallet | null {
  const wallet = dtos?.find((w) => w.isDefault) || dtos?.[0];
  if (!wallet) return null;
  return { id: wallet.id, address: wallet.address, verified: wallet.verified ?? true };
}

export function toWithdrawalHistory(dtos: WithdrawalRecordDto[] | undefined): WithdrawalRecord[] {
  return (dtos ?? []).map((dto, index) => {
    const id = dto.id || `wd-${index}`;
    return {
      id,
      code: formatWithdrawalCode(id),
      createdAt: dateTimeFormatter.format(new Date(dto.createdAt)),
      amount: dto.amount,
      received: dto.netAmount,
      status: HISTORY_STATUS_MAP.get(dto.status) ?? WithdrawalStatus.CONFIRMING,
      txHash: dto.txHash ?? null
    };
  });
}

function buildSteps(dto: WithdrawalRecordDto): WithdrawalStep[] {
  const broadcast = dto.status === WithdrawalDtoStatus.BROADCAST;
  return [
    {
      key: WithdrawalStepKey.CREATED,
      state: WithdrawalStepState.DONE,
      time: timeFormatter.format(new Date(dto.createdAt))
    },
    {
      key: WithdrawalStepKey.BROADCAST,
      state: broadcast ? WithdrawalStepState.DONE : WithdrawalStepState.ACTIVE,
      txHash: dto.txHash
    },
    {
      key: WithdrawalStepKey.CONFIRMING,
      state: broadcast ? WithdrawalStepState.ACTIVE : WithdrawalStepState.PENDING
    },
    { key: WithdrawalStepKey.COMPLETED, state: WithdrawalStepState.PENDING }
  ];
}

export function toRunningWithdrawal(
  dtos: WithdrawalRecordDto[] | undefined
): RunningWithdrawal | null {
  const pending = (dtos ?? []).find((dto) => RUNNING_STATUSES.has(dto.status));
  if (!pending) return null;
  const broadcast = pending.status === WithdrawalDtoStatus.BROADCAST;
  return {
    code: formatWithdrawalCode(pending.id),
    amount: pending.amount,
    received: pending.netAmount,
    confirmations: {
      done: broadcast ? CONFIRMATIONS_AFTER_BROADCAST : CONFIRMATIONS_BEFORE_BROADCAST,
      required: CONFIRMATIONS_REQUIRED
    },
    steps: buildSteps(pending)
  };
}

interface WithdrawLockInput {
  available: number;
  hasRunning: boolean;
  hasWallet: boolean;
  isAgentLinked: boolean;
}

export function computeWithdrawLock({
  available,
  hasRunning,
  hasWallet,
  isAgentLinked
}: WithdrawLockInput): WithdrawLock | null {
  if (available < 0) return WithdrawLock.NEGATIVE;
  if (hasRunning || hasWallet) return null;
  return isAgentLinked ? WithdrawLock.NO_WALLET : WithdrawLock.UNLINKED;
}
