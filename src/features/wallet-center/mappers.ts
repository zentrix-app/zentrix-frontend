import { UNKNOWN_VALUE, WALLET_DISPLAY_LOCALE } from './constants';
import { formatWithdrawalCode } from './format';
import { PayoutStatus, type PayoutDetailDto } from '@/features/payout/types';
import {
  PayoutWalletStatus,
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
import { mapRefundReason } from './withdraw-errors';

const PAYOUT_TO_WITHDRAWAL_STATUS = new Map<PayoutStatus, WithdrawalDtoStatus>([
  [PayoutStatus.REQUESTED, WithdrawalDtoStatus.REQUESTED],
  [PayoutStatus.PENDING, WithdrawalDtoStatus.PENDING],
  [PayoutStatus.BROADCAST, WithdrawalDtoStatus.BROADCAST],
  [PayoutStatus.CONFIRMED, WithdrawalDtoStatus.CONFIRMED],
  [PayoutStatus.FAILED, WithdrawalDtoStatus.FAILED],
  [PayoutStatus.NEEDS_REVIEW, WithdrawalDtoStatus.NEEDS_REVIEW]
]);

const RUNNING_STATUSES: ReadonlySet<WithdrawalDtoStatus | undefined> = new Set([
  WithdrawalDtoStatus.REQUESTED,
  WithdrawalDtoStatus.PENDING,
  WithdrawalDtoStatus.BROADCAST,
  WithdrawalDtoStatus.NEEDS_REVIEW
]);

const confirming = () => WithdrawalStatus.CONFIRMING;
const HISTORY_STATUS_MAP: Record<
  WithdrawalDtoStatus,
  (w: WithdrawalRecordDto) => WithdrawalStatus
> = {
  [WithdrawalDtoStatus.REQUESTED]: confirming,
  [WithdrawalDtoStatus.PENDING]: confirming,
  [WithdrawalDtoStatus.BROADCAST]: confirming,
  [WithdrawalDtoStatus.NEEDS_REVIEW]: () => WithdrawalStatus.UNDER_REVIEW,
  [WithdrawalDtoStatus.CONFIRMED]: () => WithdrawalStatus.SUCCESS,
  // Refunds only happen before broadcast (no txHash) or on a chain-reported failure
  [WithdrawalDtoStatus.FAILED]: (w) =>
    w.txHash ? WithdrawalStatus.FAILED_REFUNDED : WithdrawalStatus.FAILED_BEFORE_SEND
};

function formatDateTime(iso: string, options: Intl.DateTimeFormatOptions): string {
  const date = new Date(iso);
  return Number.isNaN(date.getTime())
    ? UNKNOWN_VALUE
    : new Intl.DateTimeFormat(WALLET_DISPLAY_LOCALE, options).format(date);
}

export function toWalletBalances(dto: WalletBalanceDto | undefined): WalletBalances {
  return {
    available: dto?.availableBalance ?? 0,
    processing: dto?.pendingBalance ?? 0,
    withdrawn: dto?.totalWithdrawn ?? 0
  };
}

// Only ACTIVE wallets can receive withdrawals (user-spec §5); prefer the default one
export function toPayoutWallet(dtos: PayoutWalletDto[] | undefined): PayoutWallet | null {
  const active = (dtos ?? []).filter((w) => w.status === PayoutWalletStatus.ACTIVE);
  const chosen = active.find((w) => w.isDefault) ?? active[0];
  return chosen ? { id: chosen.id, address: chosen.address, verified: true } : null;
}

// Unknown statuses stay "confirming" so money is never shown as settled or refunded by mistake
export function mapWithdrawalStatus(w: WithdrawalRecordDto): WithdrawalStatus {
  const mapper = w.status ? HISTORY_STATUS_MAP[w.status] : undefined;
  return mapper ? mapper(w) : WithdrawalStatus.CONFIRMING;
}

export function toWithdrawalRecord(w: WithdrawalRecordDto, index: number): WithdrawalRecord {
  const id = w.id || `wd-${index}`;
  const refundReason =
    w.status === WithdrawalDtoStatus.FAILED ? mapRefundReason(w.failureReason) : null;
  return {
    id,
    // No backend id: no code to show rather than a made-up one
    code: w.id ? formatWithdrawalCode(w.id) : UNKNOWN_VALUE,
    createdAt: formatDateTime(w.createdAt, { dateStyle: 'short', timeStyle: 'short' }),
    amount: w.amount,
    received: w.netAmount,
    status: mapWithdrawalStatus(w),
    txHash: w.txHash ?? null,
    ...(refundReason ? { refundReason } : {})
  };
}

export function toWithdrawalHistory(dtos: WithdrawalRecordDto[] | undefined): WithdrawalRecord[] {
  return (dtos ?? []).map(toWithdrawalRecord);
}

export function findRunningWithdrawal(
  dtos: WithdrawalRecordDto[] | undefined
): WithdrawalRecordDto | undefined {
  return (dtos ?? []).find((w) => RUNNING_STATUSES.has(w.status));
}

/** Merges live payout-svc status/txHash into the matching withdrawal record. */
export function mergePayoutStatus(
  dtos: WithdrawalRecordDto[] | undefined,
  payout: PayoutDetailDto | undefined
): WithdrawalRecordDto[] | undefined {
  if (!dtos || !payout?.withdrawalId) return dtos;
  const mappedStatus = PAYOUT_TO_WITHDRAWAL_STATUS.get(payout.status);
  return dtos.map((item) =>
    item.id === payout.withdrawalId
      ? {
          ...item,
          ...(mappedStatus ? { status: mappedStatus } : {}),
          ...(payout.txHash ? { txHash: payout.txHash } : {}),
          ...(payout.confirmedBlock !== undefined ? { confirmedBlock: payout.confirmedBlock } : {}),
          ...(payout.errorReason ? { failureReason: payout.errorReason } : {})
        }
      : item
  );
}

function buildSteps(w: WithdrawalRecordDto): WithdrawalStep[] {
  const sent = w.status === WithdrawalDtoStatus.BROADCAST || Boolean(w.txHash);
  const reviewing = w.status === WithdrawalDtoStatus.NEEDS_REVIEW;
  return [
    {
      key: WithdrawalStepKey.CREATED,
      state: WithdrawalStepState.DONE,
      time: formatDateTime(w.createdAt, { timeStyle: 'short' })
    },
    {
      key: WithdrawalStepKey.BROADCAST,
      state: sent ? WithdrawalStepState.DONE : WithdrawalStepState.ACTIVE,
      txHash: w.txHash
    },
    {
      key: WithdrawalStepKey.CONFIRMING,
      state: sent || reviewing ? WithdrawalStepState.ACTIVE : WithdrawalStepState.PENDING
    },
    { key: WithdrawalStepKey.COMPLETED, state: WithdrawalStepState.PENDING }
  ];
}

// No confirmation count: the backend exposes no live block progress
export function toRunningWithdrawal(
  dtos: WithdrawalRecordDto[] | undefined
): RunningWithdrawal | null {
  const w = findRunningWithdrawal(dtos);
  if (!w) return null;
  return {
    code: w.id ? formatWithdrawalCode(w.id) : UNKNOWN_VALUE,
    amount: w.amount,
    received: w.netAmount,
    underReview: w.status === WithdrawalDtoStatus.NEEDS_REVIEW,
    steps: buildSteps(w)
  };
}

export interface WithdrawLockInput {
  loadFailed: boolean;
  available: number;
  payoutWallet: PayoutWallet | null;
  wallets: PayoutWalletDto[] | undefined;
  agentLinked: boolean;
}

export function computeWithdrawLock({
  loadFailed,
  available,
  payoutWallet,
  wallets,
  agentLinked
}: WithdrawLockInput): WithdrawLock | null {
  if (loadFailed) return WithdrawLock.LOAD_FAILED;
  if (available < 0) return WithdrawLock.NEGATIVE;
  if (payoutWallet?.verified) return null;
  if (wallets?.some((w) => w.status === PayoutWalletStatus.PENDING_OTP)) {
    return WithdrawLock.UNVERIFIED;
  }
  return agentLinked ? WithdrawLock.NO_WALLET : WithdrawLock.UNLINKED;
}
