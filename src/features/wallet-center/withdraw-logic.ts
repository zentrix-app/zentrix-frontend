import {
  PayoutWalletStatusEnum,
  WithdrawLockEnum,
  WithdrawalDtoStatusEnum,
  WithdrawalStatusEnum,
  WithdrawalStepKeyEnum,
  WithdrawalStepStateEnum,
  type PayoutWallet,
  type PayoutWalletDto,
  type RunningWithdrawal,
  type WithdrawLock,
  type WithdrawalDtoStatus,
  type WithdrawalRecord,
  type WithdrawalRecordDto,
  type WithdrawalStatus,
  type WithdrawalStep
} from './types';
import { formatWithdrawalCode } from './format';
import { mapRefundReason } from './withdraw-errors';

const RUNNING_DTO_STATUSES: ReadonlySet<WithdrawalDtoStatus> = new Set([
  WithdrawalDtoStatusEnum.PENDING,
  WithdrawalDtoStatusEnum.BROADCAST,
  WithdrawalDtoStatusEnum.NEEDS_REVIEW
]);

// Only ACTIVE wallets can receive withdrawals (user-spec §5); prefer the default one
export function selectPayoutWallet(wallets: PayoutWalletDto[] | undefined): PayoutWallet | null {
  const active = (wallets ?? []).filter((w) => w.status === PayoutWalletStatusEnum.ACTIVE);
  const chosen = active.find((w) => w.isDefault) ?? active[0];
  return chosen ? { id: chosen.id, address: chosen.address, verified: true } : null;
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
  if (loadFailed) return WithdrawLockEnum.LOAD_FAILED;
  if (available < 0) return WithdrawLockEnum.NEGATIVE;
  if (payoutWallet?.verified) return null;
  if (wallets && wallets.some((w) => w.status === PayoutWalletStatusEnum.PENDING_OTP)) {
    return WithdrawLockEnum.UNVERIFIED;
  }
  return agentLinked ? WithdrawLockEnum.NO_WALLET : WithdrawLockEnum.UNLINKED;
}

const HISTORY_STATUS_MAP: Record<
  WithdrawalDtoStatusEnum,
  (w: WithdrawalRecordDto) => WithdrawalStatus
> = {
  [WithdrawalDtoStatusEnum.PENDING]: () => WithdrawalStatusEnum.CONFIRMING,
  [WithdrawalDtoStatusEnum.BROADCAST]: () => WithdrawalStatusEnum.CONFIRMING,
  [WithdrawalDtoStatusEnum.NEEDS_REVIEW]: () => WithdrawalStatusEnum.UNDER_REVIEW,
  [WithdrawalDtoStatusEnum.CONFIRMED]: () => WithdrawalStatusEnum.SUCCESS,
  // Refunds only happen before broadcast (no txHash) or on a chain-reported failure
  [WithdrawalDtoStatusEnum.FAILED]: (w) =>
    w.txHash ? WithdrawalStatusEnum.FAILED_REFUNDED : WithdrawalStatusEnum.FAILED_BEFORE_SEND
};

// Unknown statuses stay "confirming" so money is never shown as settled or refunded by mistake
export function mapWithdrawalStatus(w: WithdrawalRecordDto): WithdrawalStatus {
  const mapper = HISTORY_STATUS_MAP[w.status as WithdrawalDtoStatusEnum];
  return mapper ? mapper(w) : WithdrawalStatusEnum.CONFIRMING;
}

function formatDateTime(iso: string, options: Intl.DateTimeFormatOptions): string {
  const date = new Date(iso);
  return Number.isNaN(date.getTime())
    ? '—'
    : new Intl.DateTimeFormat('vi-VN', options).format(date);
}

export function toWithdrawalRecord(w: WithdrawalRecordDto, index: number): WithdrawalRecord {
  const id = w.id || `wd-${index}`;
  const refundReason =
    w.status === WithdrawalDtoStatusEnum.FAILED ? mapRefundReason(w.failureReason) : null;
  return {
    id,
    code: formatWithdrawalCode(id),
    createdAt: formatDateTime(w.createdAt, { dateStyle: 'short', timeStyle: 'short' }),
    amount: w.amount,
    received: w.netAmount,
    status: mapWithdrawalStatus(w),
    txHash: w.txHash ?? null,
    ...(refundReason ? { refundReason } : {})
  };
}

export function findRunningWithdrawal(
  history: WithdrawalRecordDto[] | undefined
): WithdrawalRecordDto | undefined {
  return (history ?? []).find((w) => RUNNING_DTO_STATUSES.has(w.status));
}

function buildSteps(w: WithdrawalRecordDto): WithdrawalStep[] {
  const sent = w.status === WithdrawalDtoStatusEnum.BROADCAST || Boolean(w.txHash);
  return [
    {
      key: WithdrawalStepKeyEnum.CREATED,
      state: WithdrawalStepStateEnum.DONE,
      time: formatDateTime(w.createdAt, { timeStyle: 'short' })
    },
    {
      key: WithdrawalStepKeyEnum.BROADCAST,
      state: sent ? WithdrawalStepStateEnum.DONE : WithdrawalStepStateEnum.ACTIVE,
      txHash: w.txHash
    },
    {
      key: WithdrawalStepKeyEnum.CONFIRMING,
      state:
        sent || w.status === WithdrawalDtoStatusEnum.NEEDS_REVIEW
          ? WithdrawalStepStateEnum.ACTIVE
          : WithdrawalStepStateEnum.PENDING
    },
    { key: WithdrawalStepKeyEnum.COMPLETED, state: WithdrawalStepStateEnum.PENDING }
  ];
}

export function toRunningWithdrawal(w: WithdrawalRecordDto | undefined): RunningWithdrawal | null {
  if (!w) return null;
  return {
    code: formatWithdrawalCode(w.id),
    amount: w.amount,
    received: w.netAmount,
    underReview: w.status === WithdrawalDtoStatusEnum.NEEDS_REVIEW,
    steps: buildSteps(w)
  };
}
