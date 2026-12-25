'use client';

import * as React from 'react';
import { useTranslations } from 'next-intl';
import { toast } from 'sonner';

import { ConfirmDialog } from '@/components/zentrix/confirm-dialog';
import { ZButton } from '@/components/zentrix/primitives';
import { formatAmount } from '@/lib/format-number';
import { loadErrorReason } from '@/lib/services/load-error';

import { useCancelWithdrawal } from '../queries';
import { mapWithdrawRequestError } from '../withdraw-errors';

interface CancelWithdrawalButtonProps {
  id: string;
  amount: number;
}

export function CancelWithdrawalButton({ id, amount }: CancelWithdrawalButtonProps) {
  const t = useTranslations('walletCenter.cancel');
  const tForm = useTranslations('walletCenter.form');
  const tCommon = useTranslations('common');
  const cancelWithdrawal = useCancelWithdrawal();
  const [open, setOpen] = React.useState(false);
  const values = { amount: formatAmount(amount) };

  async function handleCancel(): Promise<void> {
    try {
      await cancelWithdrawal.mutateAsync(id);
      toast.success(t('done', values));
    } catch (error) {
      const known = mapWithdrawRequestError(error);
      toast.error(t('failed'), {
        description: known
          ? tForm(known.key, known.values)
          : tCommon(`loadErrors.${loadErrorReason(error)}`)
      });
    }
    setOpen(false);
  }

  return (
    <>
      <ZButton size='sm' onClick={() => setOpen(true)}>
        {t('button')}
      </ZButton>
      <ConfirmDialog
        open={open}
        onOpenChange={setOpen}
        title={t('title')}
        description={t('body', values)}
        confirmLabel={t('confirm')}
        pending={cancelWithdrawal.isPending}
        onConfirm={() => void handleCancel()}
      />
    </>
  );
}
