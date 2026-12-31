import * as React from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { toast } from 'sonner';

import { formatAmount } from '@/lib/format-number';
import { walletKeys } from '@/lib/query-keys';

import { findRunningWithdrawals, toRunningWithdrawals } from './running-withdrawals';
import { WithdrawalOutcome, type RunningWithdrawal, type WithdrawalRecordDto } from './types';

interface TrackedWithdrawals {
  running: RunningWithdrawal[];
  dismiss: (id: string) => void;
}

/**
 * Withdrawals seen running on this page stay listed after they finish, until dismissed.
 * `booked` comes from wallet-svc alone; `live` also has the payout-svc status merged in.
 */
export function useTrackedWithdrawals(
  booked: WithdrawalRecordDto[] | undefined,
  live: WithdrawalRecordDto[] | undefined
): TrackedWithdrawals {
  const t = useTranslations('walletCenter.running');
  const queryClient = useQueryClient();
  const [tracked, setTracked] = React.useState<ReadonlySet<string>>(new Set());
  const announced = React.useRef(new Set<string>());

  const unseen = findRunningWithdrawals(booked).filter(({ id }) => id && !tracked.has(id));
  if (unseen.length > 0) setTracked(new Set([...tracked, ...unseen.map(({ id }) => id)]));

  const running = toRunningWithdrawals(live, tracked);

  React.useEffect(() => {
    for (const { id, amount, received, outcome } of running) {
      const completed = outcome === WithdrawalOutcome.COMPLETED;
      // The cancel button reports a cancellation itself
      if (!completed && outcome !== WithdrawalOutcome.REFUNDED) continue;
      if (announced.current.has(id)) continue;
      announced.current.add(id);
      if (completed) toast.success(t('toastCompleted', { amount: formatAmount(received) }));
      else toast.error(t('toastRefunded', { amount: formatAmount(amount) }));
      // The balance was loaded before the money moved
      void queryClient.invalidateQueries({ queryKey: walletKeys.all });
    }
  });

  return {
    running,
    dismiss: (id) => setTracked((ids) => new Set([...ids].filter((other) => other !== id)))
  };
}
