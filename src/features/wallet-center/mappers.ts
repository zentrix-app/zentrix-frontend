import { MAX_POLLED_PAYOUTS, UNKNOWN_VALUE, WALLET_DISPLAY_LOCALE } from './constants';
import { formatWithdrawalCode } from './format';
import { KycStatus, type KycState } from '@/features/kyc/types';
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
import { describeRefund, isCanceledByMember } from './withdraw-errors';

const PAYOUT_TO_WITHDRAWAL_STATUS = new Map<PayoutStatus, WithdrawalDtoStatus>([
  [PayoutStatus.REQUESTED, WithdrawalDtoStatus.REQUESTED],
  [PayoutStatus.PENDING, WithdrawalDtoStatus.PENDING],
  // wallet-svc keeps a queued withdrawal PENDING
  [PayoutStatus.QUEUED, WithdrawalDtoStatus.PENDING],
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
  [WithdrawalDtoStatus.FAILED]: (w) => {
    if (isCanceledByMember(w.failureReason)) return WithdrawalStatus.CANCELED;
    return w.txHash ? WithdrawalStatus.FAILED_REFUNDED : WithdrawalStatus.FAILED_BEFORE_SEND;
  }
};

interface LimitsQueryState {
  data?: WithdrawConfig;
  isError: boolean;
}

export function formatDateTime(iso: string, options: Intl.DateTimeFormatOptions): string {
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
    held: dto?.heldBalance ?? 0,
    processing: dto?.pendingBalance ?? 0,
    withdrawn: dto?.totalWithdrawn ?? 0
  };
}

export function isCoolingDown({ usableAt }: { usableAt?: string }, now = Date.now()): boolean {
  return usableAt !== undefined && Date.parse(usableAt) > now;
}

/**
 * Only ACTIVE wallets can receive withdrawals (user-spec §5). The default one is preferred, but while
 * it is still cooling down an older usable address keeps withdrawals possible.
 */
export function toPayoutWallet(
  dtos: PayoutWalletDto[] | undefined,
  now = Date.now()
): PayoutWallet | null {
  const active = (dtos ?? []).filter((w) => w.status === PayoutWalletStatus.ACTIVE);
  const usable = active.filter((w) => !isCoolingDown(w, now));
  const candidates = usable.length > 0 ? usable : active;
  const chosen = candidates.find((w) => w.isDefault) ?? candidates[0];
  if (!chosen) return null;
  return {
    id: chosen.id,
    address: chosen.address,
    verified: true,
    ...(isCoolingDown(chosen, now) ? { usableAt: chosen.usableAt } : {})
  };
}

// Unknown statuses stay "confirming" so money is never shown as settled or refunded by mistake
export function mapWithdrawalStatus(w: WithdrawalRecordDto): WithdrawalStatus {
  const mapper = w.status ? HISTORY_STATUS_MAP[w.status] : undefined;
  return mapper ? mapper(w) : WithdrawalStatus.CONFIRMING;
}

export function toWithdrawalRecord(w: WithdrawalRecordDto, index: number): WithdrawalRecord {
  const id = w.id || `wd-${index}`;
  const refund = w.status === WithdrawalDtoStatus.FAILED ? describeRefund(w.failureReason) : {};
  return {
    id,
    // No backend id: no code to show rather than a made-up one
    code: w.id ? formatWithdrawalCode(w.id) : UNKNOWN_VALUE,
    createdAt: formatDateTime(w.createdAt, { dateStyle: 'short', timeStyle: 'short' }),
    amount: w.amount,
    received: w.netAmount,
    status: mapWithdrawalStatus(w),
    txHash: w.txHash ?? null,
    ...refund,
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

// Several can run at once: queued payouts wait together
export function findPayoutsToPoll(dtos: WithdrawalRecordDto[] | undefined): string[] {
  return findRunningWithdrawals(dtos)
    .filter(hasPayoutRecord)
    .slice(0, MAX_POLLED_PAYOUTS)
    .map((w) => w.id);
}

function applyPayout(item: WithdrawalRecordDto, payout: PayoutDetailDto): WithdrawalRecordDto {
  const mappedStatus = PAYOUT_TO_WITHDRAWAL_STATUS.get(payout.status);
  return {
    ...item,
    ...(mappedStatus ? { status: mappedStatus } : {}),
    ...(payout.txHash ? { txHash: payout.txHash } : {}),
    ...(payout.confirmedBlock !== undefined ? { confirmedBlock: payout.confirmedBlock } : {}),
    ...(payout.errorReason ? { failureReason: payout.errorReason } : {}),
    ...(payout.status === PayoutStatus.QUEUED
      ? { queue: { reason: payout.queueReason, nextAttemptAt: payout.nextAttemptAt } }
      : {})
  };
}

/** Merges live payout-svc status/txHash into the matching withdrawal records. */
export function mergePayoutStatuses(
  dtos: WithdrawalRecordDto[] | undefined,
  payouts: PayoutDetailDto[]
): WithdrawalRecordDto[] | undefined {
  if (!dtos || payouts.length === 0) return dtos;
  const byWithdrawal = new Map(payouts.map((payout) => [payout.withdrawalId, payout]));
  return dtos.map((item) => {
    const payout = item.id ? byWithdrawal.get(item.id) : undefined;
    return payout ? applyPayout(item, payout) : item;
  });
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
    id: w.id,
    code: w.id ? formatWithdrawalCode(w.id) : UNKNOWN_VALUE,
    amount: w.amount,
    received: w.netAmount,
    underReview: w.status === WithdrawalDtoStatus.NEEDS_REVIEW,
    awaitingApproval: w.status === WithdrawalDtoStatus.PENDING_APPROVAL,
    ...(w.queue ? { queue: w.queue } : {}),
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
  // Undefined while unknown; wallet-svc still refuses the request itself
  kyc?: Pick<KycState, 'required' | 'status'>;
}

function kycLock(kyc: WithdrawLockInput['kyc']): WithdrawLock | null {
  if (!kyc?.required || kyc.status === KycStatus.APPROVED) return null;
  return kyc.status === KycStatus.PENDING ? WithdrawLock.KYC_PENDING : WithdrawLock.KYC_REQUIRED;
}

export function computeWithdrawLock({
  loadFailed,
  walletStatus,
  available,
  payoutWallet,
  wallets,
  agentLinked,
  kyc
}: WithdrawLockInput): WithdrawLock | null {
  if (loadFailed) return WithdrawLock.LOAD_FAILED;
  if (walletStatus === WalletAccountStatus.FROZEN) return WithdrawLock.FROZEN;
  if (available < 0) return WithdrawLock.NEGATIVE;
  const identityLock = kycLock(kyc);
  if (identityLock) return identityLock;
  if (payoutWallet?.verified) return payoutWallet.usableAt ? WithdrawLock.COOLING_DOWN : null;
  if (wallets?.some((w) => w.status === PayoutWalletStatus.PENDING_OTP)) {
    return WithdrawLock.UNVERIFIED;
  }
  return agentLinked ? WithdrawLock.NO_WALLET : WithdrawLock.UNLINKED;
}
