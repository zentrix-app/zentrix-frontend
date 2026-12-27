'use client';

import type * as React from 'react';
import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { Icons } from '@/components/icons';
import {
  ZButton,
  ZCard,
  ZCardBody,
  ZCardHeader,
  ZIconTile,
  type ZSpan,
  type ZTone
} from '@/components/zentrix/primitives';
import { formatAmount } from '@/lib/format-number';
import { ChurnSignalType } from '../enums';
import type { ChurnSignalItem } from '../types';

type SignalIcon = React.ComponentType<{ size?: number }>;

const CHURN_CONFIG: Record<ChurnSignalType, { tone: ZTone; icon: SignalIcon }> = {
  [ChurnSignalType.COOLING]: { tone: 'warn', icon: Icons.trendingDown },
  [ChurnSignalType.SILENT]: { tone: 'info', icon: Icons.zClock }
};

interface ChurnRadarCardProps {
  signals: ChurnSignalItem[];
  currency: string;
  span?: ZSpan;
}

/** Who trades less than the week before. */
export function ChurnRadarCard({ signals, currency, span = 6 }: ChurnRadarCardProps) {
  const t = useTranslations('cashflowAgent');

  return (
    <ZCard span={span} aria-label={t('churn.title')}>
      <ZCardHeader title={t('churn.title')} />
      <ZCardBody className='gap-2.5'>
        {signals.map(({ id, type, name, recent7dUsd, prior7dUsd, href }) => {
          const { tone, icon: SignalIcon } = CHURN_CONFIG[type];
          return (
            <div
              key={`${type}-${id}`}
              className='border-z-line-soft bg-z-sunken flex items-center justify-between gap-3 rounded-xl border px-3.5 py-2.5'
            >
              <div className='flex min-w-0 flex-1 items-center gap-2.5'>
                <ZIconTile tone={tone} size='sm'>
                  <SignalIcon size={14} />
                </ZIconTile>
                <div className='min-w-0'>
                  <div className='text-z-fg truncate text-[13px] font-semibold'>{name}</div>
                  <div className='text-z-muted text-[11.5px]'>
                    {t(`churn.desc.${type}`, {
                      recent: formatAmount(recent7dUsd),
                      prior: formatAmount(prior7dUsd),
                      currency
                    })}
                  </div>
                </div>
              </div>
              <ZButton asChild size='sm' className='shrink-0'>
                <Link href={href} aria-label={`${t('actions.open')}: ${name}`}>
                  {t('actions.open')}
                  <Icons.zChevronRight size={13} />
                </Link>
              </ZButton>
            </div>
          );
        })}
      </ZCardBody>
    </ZCard>
  );
}
