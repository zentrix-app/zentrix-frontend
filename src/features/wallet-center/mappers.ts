import { UNKNOWN_VALUE, WALLET_DISPLAY_LOCALE } from './constants';
import { formatWithdrawalCode } from './format';
import { PayoutStatus, type PayoutDetailDto } from '@/features/payout/types';
import {
  LimitsState,
  PayoutWalletStatus,
  WalletAccountStatus,
  WithdrawLock,
  WithdrawalDtoStatus,
  WithdrawalSource,
  WithdrawalStatus,
  WithdrawalStepKey,
  WithdrawalStepState,
  type PayoutWallet,
  type PayoutWalletDto,
  type RunningWithdrawal,
  type WalletBalanceDto,
  type WalletBalances,
  type WithdrawConfig,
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
  WithdrawalDtoStatus.PENDING_APPROVAL,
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
  [WithdrawalDtoStatus.PENDING_APPROVAL]: () => WithdrawalStatus.PENDING_APPROVAL,
  [WithdrawalDtoStatus.PENDING]: confirming,
  [WithdrawalDtoStatus.BROADCAST]: confirming,
  [WithdrawalDtoStatus.NEEDS_REVIEW]: () => WithdrawalStatus.UNDER_REVIEW,
  [WithdrawalDtoStatus.CONFIRMED]: () => WithdrawalStatus.SUCCESS,
  // Refunds only happen before broadcast (no txHash) or on a chain-reported failure
  [WithdrawalDtoStatus.FAILED]: (w) =>
    w.txHash ? WithdrawalStatus.FAILED_REFUNDED : WithdrawalStatus.FAILED_BEFORE_SEND
};

interface LimitsQueryState {
  data?: WithdrawConfig;
  isError: boolean;
}

function formatDateTime(iso: string, options: Intl.DateTimeFormatOptions): string {
  const date = new Date(iso);
  return Number.isNaN(date.getTime())
    ? UNKNOWN_VALUE
    : new Intl.DateTimeFormat(WALLET_DISPLAY_LOCALE, options).format(date);
}

// A failed refresh keeps the limits already loaded
export function toLimitsState({ data, isError }: LimitsQueryState): LimitsState {
  if (data) return LimitsState.READY;
  return isError ? LimitsState.FAILED : LimitsState.LOADING;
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
    ...(refundReason ? { refundReason } : {}),
    ...(w.source === WithdrawalSource.AUTO ? { isAuto: true } : {})
  };
}

export function toWithdrawalHistory(dtos: WithdrawalRecordDto[] | undefined): WithdrawalRecord[] {
  return (dtos ?? []).map(toWithdrawalRecord);
}

export function findRunningWithdrawals(
  dtos: WithdrawalRecordDto[] | undefined
): WithdrawalRecordDto[] {
  return (dtos ?? []).filter((w) => RUNNING_STATUSES.has(w.status));
}

// payout-svc has no record until an admin approves, so asking it would only return 404
function hasPayoutRecord(w: WithdrawalRecordDto): boolean {
  return Boolean(w.id) && w.status !== WithdrawalDtoStatus.PENDING_APPROVAL;
}

// The withdrawal to poll, even when a newer one is still awaiting approval
export function findPayoutToPoll(
  dtos: WithdrawalRecordDto[] | undefined
): WithdrawalRecordDto | undefined {
  return findRunningWithdrawals(dtos).find(hasPayoutRecord);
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
export function toRunningWithdrawals(dtos: WithdrawalRecordDto[] | undefined): RunningWithdrawal[] {
  return findRunningWithdrawals(dtos).map((w) => ({
    code: w.id ? formatWithdrawalCode(w.id) : UNKNOWN_VALUE,
    amount: w.amount,
    received: w.netAmount,
    underReview: w.status === WithdrawalDtoStatus.NEEDS_REVIEW,
    awaitingApproval: w.status === WithdrawalDtoStatus.PENDING_APPROVAL,
    steps: buildSteps(w)
  }));
}

export interface WithdrawLockInput {
  loadFailed: boolean;
  walletStatus?: WalletAccountStatus;
  available: number;
  payoutWallet: PayoutWallet | null;
  wallets: PayoutWalletDto[] | undefined;
  agentLinked: boolean;
}

export function computeWithdrawLock({
  loadFailed,
  walletStatus,
  available,
  payoutWallet,
  wallets,
  agentLinked
}: WithdrawLockInput): WithdrawLock | null {
  if (loadFailed) return WithdrawLock.LOAD_FAILED;
  if (walletStatus === WalletAccountStatus.FROZEN) return WithdrawLock.FROZEN;
  if (available < 0) return WithdrawLock.NEGATIVE;
  if (payoutWallet?.verified) return null;
  if (wallets?.some((w) => w.status === PayoutWalletStatus.PENDING_OTP)) {
    return WithdrawLock.UNVERIFIED;
  }
  return agentLinked ? WithdrawLock.NO_WALLET : WithdrawLock.UNLINKED;
}
