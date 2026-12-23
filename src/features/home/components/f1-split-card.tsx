import Link from 'next/link';
import { useTranslations } from 'next-intl';

import { Icons } from '@/components/icons';
import { ZCard, ZCardBody, ZCardHeader, ZNote, zText } from '@/components/zentrix/primitives';
import { ROUTES, tradeDetailHref } from '@/config/routes';
import { formatAmount, formatPercent } from '@/lib/format-number';
import type { F1BranchSplit } from '../types';
import { SplitBreakdown, type SplitPart } from './split-breakdown';

interface F1SplitCardProps {
  data: F1BranchSplit;
}

export function F1SplitCard({ data }: F1SplitCardProps) {
  const t = useTranslations('home.f1.split');
  const { you, traders } = data;
  const parts: SplitPart[] = [
    {
      key: 'you',
      label: t('you', { pct: formatPercent(you.pct) }),
      amount: you.amount,
      pct: you.pct
    },
    {
      key: 'f2',
      label: t('traders', { count: traders.count, pct: formatPercent(traders.pct) }),
      amount: traders.amount,
      pct: traders.pct
    }
  ];

  return (
    <ZCard span={8} aria-label={t('title')}>
      <ZCardHeader
        title={t('title')}
        action={
          data.sampleTicket ? (
            <Link
              href={tradeDetailHref(data.sampleTicket)}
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
            traders: formatPercent(traders.pct)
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
              r2: data.r2Rate === null ? t('noDeal') : formatPercent(data.r2Rate),
              b: (chunks) => <b className='num'>{chunks}</b>,
              link: (chunks) => (
                <Link href={ROUTES.DASHBOARD.NETWORK} className={zText.link}>
                  {chunks}
                </Link>
              )
            })}
          </span>
        </ZNote>
      </ZCardBody>
    </ZCard>
  );
}
