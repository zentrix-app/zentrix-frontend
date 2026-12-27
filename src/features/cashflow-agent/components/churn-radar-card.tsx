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
  ZPill,
  type ZSpan,
  type ZTone
} from '@/components/zentrix/primitives';
import { ChurnSignalType } from '../enums';
import type { ChurnSignalItem } from '../types';

type SignalIcon = React.ComponentType<{ size?: number }>;

const CHURN_CONFIG: Record<ChurnSignalType, { tone: ZTone; icon: SignalIcon }> = {
  [ChurnSignalType.COOLING]: { tone: 'warn', icon: Icons.trendingDown },
  [ChurnSignalType.SILENT]: { tone: 'info', icon: Icons.zClock },
  [ChurnSignalType.UNLINKED]: { tone: 'pri', icon: Icons.zUserPlus }
};

interface ChurnRadarCardProps {
  signals: ChurnSignalItem[];
  currency: string;
  span?: ZSpan;
}

export function ChurnRadarCard({ signals, currency, span = 6 }: ChurnRadarCardProps) {
  const t = useTranslations('cashflowAgent');

  return (
    <ZCard span={span} aria-label={t('churn.title')}>
      <ZCardHeader
        title={t('churn.title')}
        action={
          <ZPill tone={signals.length > 0 ? 'warn' : 'up'}>
            {t('churn.count', { count: signals.length })}
          </ZPill>
        }
      />
      <ZCardBody className='gap-2.5'>
        {signals.length === 0 ? (
          <div className='border-z-line-soft bg-z-sunken flex flex-1 flex-col items-center justify-center gap-2 rounded-2xl border px-5 py-8 text-center'>
            <Icons.trendingUp size={22} className='text-z-up' />
            <div className='text-z-fg text-[14px] font-semibold'>{t('churn.healthyTitle')}</div>
            <p className='text-z-muted m-0 max-w-[340px] text-[12.5px]'>{t('churn.healthyDesc')}</p>
          </div>
        ) : (
          signals.map((sig) => {
            const cfg = CHURN_CONFIG[sig.type];
            const SigIcon = cfg.icon;
            return (
              <div
                key={`${sig.type}-${sig.id}`}
                className='border-z-line-soft bg-z-sunken flex flex-wrap items-center justify-between gap-3 rounded-xl border px-3.5 py-2.5'
              >
                <div className='flex min-w-0 flex-1 items-center gap-2.5'>
                  <ZIconTile tone={cfg.tone} size='sm'>
                    <SigIcon size={14} />
                  </ZIconTile>
                  <div className='min-w-0'>
                    <div className='text-z-fg truncate text-[13px] font-semibold'>
                      {sig.type === ChurnSignalType.UNLINKED
                        ? t('churn.unlinkedName', { count: sig.name })
                        : sig.name}
                    </div>
                    <div className='text-z-muted text-[11.5px]'>
                      {t(`churn.desc.${sig.type}`, {
                        recent: sig.recent7dUsd.toFixed(2),
                        prior: sig.prior7dUsd.toFixed(2),
                        drop: sig.dropPercent ?? 0,
                        atRisk: sig.atRiskUsd.toFixed(2),
                        currency
                      })}
                    </div>
                  </div>
                </div>

                <div className='flex shrink-0 items-center gap-2'>
                  {sig.atRiskUsd > 0 && (
                    <ZPill tone='warn' className='num'>
                      -{sig.atRiskUsd.toFixed(2)} {currency}
                    </ZPill>
                  )}
                  <ZButton asChild variant='soft' size='sm'>
                    <Link href={sig.href}>
                      {t(`churn.cta.${sig.type}`)}
                      <Icons.zChevronRight size={13} />
                    </Link>
                  </ZButton>
                </div>
              </div>
            );
          })
        )}
      </ZCardBody>
    </ZCard>
  );
}
