'use client';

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
  type ZSpan
} from '@/components/zentrix/primitives';
import { ROUTES } from '@/config/routes';
import { TRADE_QUERY_KEYS, TRADE_TYPE_CLAWBACK } from '@/features/trades/constants';
import type { ClawbackAnalysis } from '../types';

interface ClawbackMonitorCardProps {
  clawback: ClawbackAnalysis;
  currency: string;
  span?: ZSpan;
  onAskClawback: () => void;
}

export function ClawbackMonitorCard({
  clawback,
  currency,
  span = 5,
  onAskClawback
}: ClawbackMonitorCardProps) {
  const t = useTranslations('cashflowAgent');
  const hasLoss = clawback.totalLossUsd > 0;
  const auditAllHref = `${ROUTES.DASHBOARD.TRADES}?${TRADE_QUERY_KEYS.TYPE}=${TRADE_TYPE_CLAWBACK}`;

  return (
    <ZCard span={span} aria-label={t('clawback.title')}>
      <ZCardHeader
        title={
          <span className='inline-flex items-center gap-2'>
            <ZIconTile tone={hasLoss ? 'down' : 'up'} size='sm'>
              {hasLoss ? <Icons.warning size={15} /> : <Icons.zShieldCheck size={15} />}
            </ZIconTile>
            <span>{t('clawback.title')}</span>
          </span>
        }
        action={
          <ZPill tone={hasLoss ? 'down' : 'up'} className='num'>
            {hasLoss ? `-${clawback.ratePercent}%` : '0%'}
          </ZPill>
        }
      />
      <ZCardBody className='gap-4'>
        {!hasLoss ? (
          <div className='border-z-line-soft bg-z-sunken flex flex-1 flex-col items-center justify-center gap-2 rounded-2xl border px-5 py-10 text-center'>
            <Icons.zShieldCheck size={24} className='text-z-up' />
            <div className='text-z-fg text-[14px] font-semibold'>{t('clawback.cleanTitle')}</div>
            <p className='text-z-muted m-0 max-w-[320px] text-[12.5px]'>
              {t('clawback.cleanDesc')}
            </p>
          </div>
        ) : (
          <>
            <div className='border-z-line-soft bg-z-sunken flex items-center justify-between gap-3 rounded-2xl border px-4 py-3'>
              <div>
                <div className='text-z-muted text-[11.5px]'>{t('clawback.totalLostLabel')}</div>
                <div className='num text-z-down text-[22px] font-bold'>
                  -{clawback.totalLossUsd.toFixed(2)} {currency}
                </div>
              </div>
              <div className='text-right'>
                <div className='text-z-muted text-[11.5px]'>{t('clawback.affectedCount')}</div>
                <div className='num text-z-fg text-[16px] font-semibold'>
                  {clawback.affectedTradesCount}
                </div>
              </div>
            </div>

            {clawback.bySymbol.length > 0 && (
              <div className='flex flex-col gap-1.5'>
                <div className='text-z-muted text-[11px] font-semibold tracking-[0.04em] uppercase'>
                  {t('clawback.bySymbolTitle')}
                </div>
                {clawback.bySymbol.map((sym) => (
                  <Link
                    key={sym.symbol}
                    href={sym.href}
                    className='border-z-line-soft hover:bg-z-hover flex pointer-coarse:min-h-11 items-center justify-between gap-2 rounded-xl border px-3 py-2 text-[13px] transition-colors'
                  >
                    <div className='flex items-center gap-2'>
                      <span className='font-mono font-semibold'>{sym.symbol}</span>
                      <span className='text-z-muted text-[11.5px]'>
                        ({sym.clawbackCount} {t('clawback.tradesUnit')})
                      </span>
                    </div>
                    <span className='num text-z-down font-semibold'>
                      -{sym.clawbackUsd.toFixed(2)} {currency}
                    </span>
                  </Link>
                ))}
              </div>
            )}

            {clawback.offenders.length > 0 && (
              <div className='flex flex-col gap-1.5'>
                <div className='text-z-muted text-[11px] font-semibold tracking-[0.04em] uppercase'>
                  {t('clawback.offendersTitle')}
                </div>
                {clawback.offenders.map((offender) => (
                  <Link
                    key={offender.id}
                    href={offender.href}
                    className='border-z-line-soft hover:bg-z-hover flex pointer-coarse:min-h-11 items-center justify-between gap-2 rounded-xl border px-3 py-2 text-[13px] transition-colors'
                  >
                    <div className='min-w-0'>
                      <div className='text-z-fg truncate font-medium'>{offender.name}</div>
                      {offender.branchName && offender.branchName !== offender.name && (
                        <div className='text-z-muted truncate text-[11px]'>
                          {offender.branchName}
                        </div>
                      )}
                    </div>
                    <span className='num text-z-down shrink-0 font-semibold'>
                      -{offender.clawbackUsd.toFixed(2)} {currency}
                    </span>
                  </Link>
                ))}
              </div>
            )}

            <div className='border-z-line-soft mt-auto flex flex-wrap items-center justify-between gap-2 border-t pt-3'>
              <ZButton variant='soft' size='sm' onClick={onAskClawback}>
                <Icons.zAiAgent size={13} />
                {t('insights.askCta')}
              </ZButton>
              <ZButton asChild variant='default' size='sm'>
                <Link href={auditAllHref}>
                  {t('clawback.viewAllCta')}
                  <Icons.zChevronRight size={13} />
                </Link>
              </ZButton>
            </div>
          </>
        )}
      </ZCardBody>
    </ZCard>
  );
}
