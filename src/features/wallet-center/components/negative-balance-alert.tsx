import Link from 'next/link';
import { getTranslations } from 'next-intl/server';

import { Icons } from '@/components/icons';
import { ZIconTile, zText } from '@/components/zentrix/primitives';
import { ROUTES } from '@/config/routes';
import { formatAmount, formatSigned } from '@/lib/format-number';
import { cn } from '@/lib/utils';

import type { WalletClawback } from '../api/types';

interface NegativeBalanceAlertProps {
  balance: number;
  clawback: WalletClawback | null;
}

// Clawback pushed Available below zero: withdrawals pause until new rebates cover it
export async function NegativeBalanceAlert({ balance, clawback }: NegativeBalanceAlertProps) {
  const t = await getTranslations('walletCenter.negative');
  const deficit = formatAmount(Math.abs(balance));

  return (
    <div
      role='alert'
      className='border-z-down-soft bg-z-down-soft flex items-start gap-3 rounded-2xl border px-5 py-[18px]'
    >
      <ZIconTile tone='down' size='sm' className='bg-z-surface'>
        <Icons.zUndo size={16} />
      </ZIconTile>
      <div className='min-w-0 flex-1'>
        <div className='text-[13px] font-semibold'>
          {t('title', { balance: formatSigned(balance) })}
        </div>
        <p className='text-z-text2 m-0 mt-1 text-[12px]'>
          {clawback
            ? t.rich('body', {
                amount: formatAmount(clawback.amount),
                reference: clawback.reference,
                deficit,
                ticket: clawback.ticket,
                link: (chunks) => (
                  <Link
                    href={`${ROUTES.DASHBOARD.TRADES}/${clawback.ticket}`}
                    className={cn(zText.link, 'font-semibold')}
                  >
                    {chunks}
                  </Link>
                ),
                mono: (chunks) => <span className={zText.mono}>{chunks}</span>
              })
            : t('bodyGeneric', { deficit })}
        </p>
        <p className='text-z-muted m-0 mt-1.5 text-[11px]'>{t('pendingSafe')}</p>
      </div>
    </div>
  );
}
