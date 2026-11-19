import Link from 'next/link';
import { getTranslations } from 'next-intl/server';

import { Icons } from '@/components/icons';
import { ZButton, ZIconTile, zSpan } from '@/components/zentrix/primitives';
import { ROUTES } from '@/config/routes';
import { formatSigned } from '@/lib/format-number';
import { cn } from '@/lib/utils';
import type { NegativeBalance } from '../api/types';

interface NegativeBalanceAlertProps {
  data: NegativeBalance;
}

export async function NegativeBalanceAlert({ data }: NegativeBalanceAlertProps) {
  const t = await getTranslations('home.f2.alert');

  return (
    <div
      role='alert'
      className={cn(
        zSpan(12),
        'border-z-down bg-z-down-soft flex flex-wrap items-center gap-3 rounded-2xl border px-4 py-3.5'
      )}
    >
      <ZIconTile tone='down' className='bg-transparent'>
        <Icons.zUndo size={18} />
      </ZIconTile>
      <span className='min-w-0 flex-1'>
        <span className='text-z-down-text block font-semibold'>
          {t('title', { amount: formatSigned(data.amount), currency: data.currency })}
        </span>
        <span className='text-z-text2 text-[12px]'>
          {t.rich('body', {
            ticket: data.ticket,
            id: data.clawbackId,
            mono: (chunks) => <span className='font-mono'>{chunks}</span>
          })}
        </span>
      </span>
      <ZButton asChild size='sm'>
        <Link href={`${ROUTES.DASHBOARD.TRADES}/${data.ticket}`}>{t('cta')}</Link>
      </ZButton>
    </div>
  );
}
