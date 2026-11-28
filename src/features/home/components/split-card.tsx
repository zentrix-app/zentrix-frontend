import Link from 'next/link';
import { useTranslations } from 'next-intl';

import { Icons } from '@/components/icons';
import { ZCard, ZCardBody, ZCardHeader, ZNote } from '@/components/zentrix/primitives';
import { ROUTES } from '@/config/routes';
import { formatAmount, formatPercent } from '@/lib/format-number';
import type { CommissionSplit } from '../types';
import { SplitBreakdown, type SplitPart } from './split-breakdown';

interface SplitCardProps {
  data: CommissionSplit;
}

export function SplitCard({ data }: SplitCardProps) {
  const t = useTranslations('home.split');
  const { you, f1, f2 } = data;
  const parts: SplitPart[] = [
    {
      key: 'you',
      label: t('you', { pct: formatPercent(you.pct) }),
      amount: you.amount,
      pct: you.pct
    },
    {
      key: 'f1',
      label: t('f1', { count: f1.count, pct: formatPercent(f1.pct) }),
      amount: f1.amount,
      pct: f1.pct
    },
    {
      key: 'f2',
      label: t('f2', { count: f2.count, pct: formatPercent(f2.pct) }),
      amount: f2.amount,
      pct: f2.pct
    }
  ];

  return (
    <ZCard span={8} aria-label={t('title')} className='min-h-[340px]'>
      <ZCardHeader
        title={t('title')}
        action={
          data.sampleTicket ? (
            <Link
              href={`${ROUTES.DASHBOARD.TRADES}/${data.sampleTicket}`}
              className='text-z-primary-text hover:text-z-fg inline-flex items-center gap-1 text-[12px] font-semibold'
            >
              {t('sampleTrade')} <Icons.zChevronRight size={14} />
            </Link>
          ) : undefined
        }
      />
      <ZCardBody className='gap-[18px]'>
        <SplitBreakdown
          parts={parts}
          currency={data.currency}
          barAria={t('barAria', {
            you: formatPercent(you.pct),
            f1: formatPercent(f1.pct),
            f2: formatPercent(f2.pct)
          })}
        />
        <ZNote className='text-[12px]'>
          <span className='text-z-muted mt-0.5'>
            <Icons.zInfo size={16} />
          </span>
          <span className='text-z-text2'>
            {t.rich('note', {
              total: formatAmount(data.total),
              currency: data.currency,
              b: (chunks) => <b className='num'>{chunks}</b>
            })}
          </span>
        </ZNote>
      </ZCardBody>
    </ZCard>
  );
}
