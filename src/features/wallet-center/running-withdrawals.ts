import { formatDateTime } from '@/lib/format-date';

import { MAX_POLLED_PAYOUTS, UNKNOWN_VALUE } from './constants';
import { formatWithdrawalCode } from './format';
import {
  WithdrawalDtoStatus,
  WithdrawalOutcome,
  WithdrawalStepKey,
  WithdrawalStepState,
  type RunningWithdrawal,
  type WithdrawalRecordDto,
  type WithdrawalStep
} from './types';
import { describeRefund, isCanceledByMember } from './withdraw-errors';

const RUNNING_STATUSES: ReadonlySet<WithdrawalDtoStatus | undefined> = new Set([
  WithdrawalDtoStatus.REQUESTED,
  WithdrawalDtoStatus.PENDING_APPROVAL,
  WithdrawalDtoStatus.PENDING,
  WithdrawalDtoStatus.BROADCAST,
  WithdrawalDtoStatus.NEEDS_REVIEW
]);

const NOTHING_TRACKED: ReadonlySet<string> = new Set();
const { DONE, ACTIVE, PENDING, FAILED } = WithdrawalStepState;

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

function toOutcome(w: WithdrawalRecordDto): WithdrawalOutcome | undefined {
  if (w.status === WithdrawalDtoStatus.CONFIRMED) return WithdrawalOutcome.COMPLETED;
  if (w.status !== WithdrawalDtoStatus.FAILED) return undefined;
  if (w.refundPending) return WithdrawalOutcome.REFUNDING;
  return isCanceledByMember(w.failureReason)
    ? WithdrawalOutcome.CANCELED
    : WithdrawalOutcome.REFUNDED;
}

// Days matter: a queued withdrawal can wait up to 72 hours
function stepTime(iso: string | undefined): string | undefined {
  return iso && !Number.isNaN(Date.parse(iso)) ? formatDateTime(iso, false) : undefined;
}

const wasSent = (w: WithdrawalRecordDto): boolean =>
  w.status === WithdrawalDtoStatus.BROADCAST || Boolean(w.txHash);

const broadcastStep = (w: WithdrawalRecordDto, state: WithdrawalStepState): WithdrawalStep => ({
  key: WithdrawalStepKey.BROADCAST,
  state,
  ...(state === DONE ? { time: stepTime(w.broadcastAt), txHash: w.txHash } : {})
});

function openingSteps(w: WithdrawalRecordDto): WithdrawalStep[] {
  const steps: WithdrawalStep[] = [
    { key: WithdrawalStepKey.CREATED, state: DONE, time: stepTime(w.createdAt) }
  ];
  if (w.status === WithdrawalDtoStatus.PENDING_APPROVAL) {
    steps.push({ key: WithdrawalStepKey.APPROVAL, state: ACTIVE });
  } else if (w.approvedAt) {
    steps.push({ key: WithdrawalStepKey.APPROVAL, state: DONE, time: stepTime(w.approvedAt) });
  }
  return steps;
}

// Where it stopped, then the way back to the available balance
function refundSteps(w: WithdrawalRecordDto): WithdrawalStep[] {
  const refund: WithdrawalStep = w.refundPending
    ? { key: WithdrawalStepKey.REFUND, state: ACTIVE }
    : { key: WithdrawalStepKey.REFUND, state: DONE, time: stepTime(w.completedAt) };
  if (isCanceledByMember(w.failureReason)) return [refund];
  if (!wasSent(w)) return [broadcastStep(w, FAILED), refund];
  return [broadcastStep(w, DONE), { key: WithdrawalStepKey.CONFIRMING, state: FAILED }, refund];
}

function payoutSteps(w: WithdrawalRecordDto): WithdrawalStep[] {
  const completed = w.status === WithdrawalDtoStatus.CONFIRMED;
  const sent = completed || wasSent(w);
  const beforeSend = w.status === WithdrawalDtoStatus.PENDING_APPROVAL ? PENDING : ACTIVE;
  const afterSend = completed ? DONE : ACTIVE;
  return [
    broadcastStep(w, sent ? DONE : beforeSend),
    { key: WithdrawalStepKey.CONFIRMING, state: sent ? afterSend : PENDING },
    completed
      ? { key: WithdrawalStepKey.COMPLETED, state: DONE, time: stepTime(w.completedAt) }
      : { key: WithdrawalStepKey.COMPLETED, state: PENDING }
  ];
}

function buildSteps(w: WithdrawalRecordDto): WithdrawalStep[] {
  const rest = w.status === WithdrawalDtoStatus.FAILED ? refundSteps(w) : payoutSteps(w);
  return [...openingSteps(w), ...rest];
}

// No confirmation count: the backend exposes no live block progress
function toRunningWithdrawal(w: WithdrawalRecordDto): RunningWithdrawal {
  const outcome = toOutcome(w);
  return {
    id: w.id,
    code: w.id ? formatWithdrawalCode(w.id) : UNKNOWN_VALUE,
    amount: w.amount,
    received: w.netAmount,
    underReview: w.status === WithdrawalDtoStatus.NEEDS_REVIEW,
    awaitingApproval: w.status === WithdrawalDtoStatus.PENDING_APPROVAL,
    ...(w.queue ? { queue: w.queue } : {}),
    ...(outcome ? { outcome } : {}),
    ...(outcome === WithdrawalOutcome.REFUNDED ? describeRefund(w.failureReason) : {}),
    steps: buildSteps(w)
  };
}

/** Withdrawals still running, plus the tracked ones that have finished, to show how they ended. */
export function toRunningWithdrawals(
  dtos: WithdrawalRecordDto[] | undefined,
  tracked: ReadonlySet<string> = NOTHING_TRACKED
): RunningWithdrawal[] {
  return (dtos ?? [])
    .filter((w) => RUNNING_STATUSES.has(w.status) || tracked.has(w.id))
    .map(toRunningWithdrawal);
}
