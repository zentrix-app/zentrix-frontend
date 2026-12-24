import { WithdrawalDtoStatus, type CreateWithdrawalResponseDto } from './types';
import type { WithdrawAttemptKey } from './withdraw-attempt-key';

export enum WithdrawOutcomeEnum {
  CREATED = 'created',
  AWAITING_APPROVAL = 'awaitingApproval',
  // A retry matched an earlier request that failed and was refunded
  REFUNDED = 'refunded'
}

const OUTCOME_BY_STATUS: ReadonlyMap<WithdrawalDtoStatus | undefined, WithdrawOutcomeEnum> =
  new Map([
    [WithdrawalDtoStatus.PENDING_APPROVAL, WithdrawOutcomeEnum.AWAITING_APPROVAL],
    [WithdrawalDtoStatus.FAILED, WithdrawOutcomeEnum.REFUNDED]
  ]);

interface SubmitWithdrawAttemptParams {
  amount: number;
  walletId: string;
  attemptKey: WithdrawAttemptKey;
  create: (idempotencyKey: string) => Promise<CreateWithdrawalResponseDto>;
}

// A thrown error keeps the key so a retry dedupes; any answered request ends the attempt
export async function submitWithdrawAttempt({
  amount,
  walletId,
  attemptKey,
  create
}: SubmitWithdrawAttemptParams): Promise<WithdrawOutcomeEnum> {
  const created = await create(attemptKey.keyFor(amount, walletId));
  attemptKey.reset();
  return OUTCOME_BY_STATUS.get(created.status) ?? WithdrawOutcomeEnum.CREATED;
}
