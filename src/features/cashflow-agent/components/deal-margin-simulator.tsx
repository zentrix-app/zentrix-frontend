'use client';

import * as React from 'react';
import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { Icons } from '@/components/icons';
import { Slider } from '@/components/ui/slider';
import {
  ZButton,
  ZCard,
  ZCardBody,
  ZCardHeader,
  ZPill,
  ZTable,
  ZTd,
  ZTh,
  zText,
  type ZTone
} from '@/components/zentrix/primitives';
import { ROUTES } from '@/config/routes';
import { cn } from '@/lib/utils';
import { PersonaTierEnum, type PersonaTier } from '@/lib/view-persona';
import {
  SIMULATOR_DEFAULT_R1,
  SIMULATOR_DEFAULT_R2,
  SIMULATOR_MAX_RATE,
  SIMULATOR_MIN_RATE,
  SIMULATOR_STEP_RATE
} from '../constants';
import { DealEfficiencyFlag } from '../enums';
import type { DownlineCashflowNode } from '../types';

const FLAG_TONE_MAP: Record<DealEfficiencyFlag, ZTone> = {
  [DealEfficiencyFlag.TOP_PERFORMER]: 'up',
  [DealEfficiencyFlag.HIGH_RATE_LOW_VOL]: 'warn',
  [DealEfficiencyFlag.NO_DEAL]: 'info',
  [DealEfficiencyFlag.BALANCED]: 'neu'
};

interface DealMarginSimulatorProps {
  tier: PersonaTier;
  branches: DownlineCashflowNode[];
  viewerR2Rate: number | null;
  currency: string;
  onAskBranch: (branch: DownlineCashflowNode) => void;
}

export function DealMarginSimulator({
  tier,
  branches,
  viewerR2Rate,
  currency,
  onAskBranch
}: DealMarginSimulatorProps) {
  const t = useTranslations('cashflowAgent');
  const isF0 = tier === PersonaTierEnum.F0;
  const [selectedId, setSelectedId] = React.useState<string>(() => branches[0]?.id ?? '');

  React.useEffect(() => {
    if (branches.length > 0 && !branches.some((b) => b.id === selectedId)) {
      setSelectedId(branches[0].id);
    }
  }, [branches, selectedId]);

  const activeBranch = branches.find((b) => b.id === selectedId) ?? branches[0];
  const baselineRate = isF0
    ? (activeBranch?.r1Rate ?? SIMULATOR_DEFAULT_R1)
    : (viewerR2Rate ?? SIMULATOR_DEFAULT_R2);

  const [simulatedRate, setSimulatedRate] = React.useState<number>(baselineRate);

  React.useEffect(() => {
    setSimulatedRate(baselineRate);
  }, [baselineRate, activeBranch?.id]);

  // Estimate gross pool from branch commission / baseline share so the What-If delta uses real flow
  const totalBranchCommission = branches.reduce((sum, b) => sum + b.commissionUsd, 0);
  const scopeCommission = isF0 ? (activeBranch?.commissionUsd ?? 0) : totalBranchCommission;
  const effectiveShare = Math.max(1, baselineRate) / 100;
  const estimatedGross = scopeCommission > 0 ? scopeCommission / effectiveShare : 0;
  const currentKeptUsd = estimatedGross * ((100 - baselineRate) / 100);
  const simulatedKeptUsd = estimatedGross * ((100 - simulatedRate) / 100);
  const retainedDeltaUsd = Number((simulatedKeptUsd - currentKeptUsd).toFixed(2));

  if (branches.length === 0) {
    return (
      <ZCard span={7}>
        <ZCardHeader title={t('dealMargin.title')} />
        <ZCardBody>
          <div className='border-z-line-soft bg-z-sunken flex flex-col items-center gap-2 rounded-2xl border px-6 py-8 text-center'>
            <Icons.zNetwork size={22} className='text-z-muted' />
            <div className='text-z-fg text-[14px] font-semibold'>{t('branches.emptyTitle')}</div>
            <p className='text-z-muted m-0 max-w-[420px] text-[13px]'>{t('branches.emptyDesc')}</p>
          </div>
        </ZCardBody>
      </ZCard>
    );
  }

  return (
    <ZCard span={7} aria-label={t('dealMargin.title')}>
      <ZCardHeader
        title={t('dealMargin.title')}
        action={
          <ZPill tone='pri'>{isF0 ? t('dealMargin.f0Badge') : t('dealMargin.f1Badge')}</ZPill>
        }
      />
      <ZCardBody className='gap-4'>
        <div className='border-z-line-soft bg-z-sunken flex flex-col gap-3 rounded-2xl border p-4'>
          <div className='flex flex-wrap items-center justify-between gap-2'>
            <div>
              <div className='text-z-muted text-[11.5px] font-medium'>
                {isF0
                  ? t('dealMargin.simulatingBranch', { name: activeBranch?.name ?? '—' })
                  : t('dealMargin.simulatingR2')}
              </div>
              <div className='mt-0.5 flex items-baseline gap-2'>
                <span className='num text-z-fg text-[22px] font-bold'>{simulatedRate}%</span>
                <span className='text-z-muted text-[12px]'>
                  {t('dealMargin.currentRateLabel', { rate: baselineRate })}
                </span>
              </div>
            </div>

            <div className='text-right'>
              <div className='text-z-muted text-[11.5px]'>{t('dealMargin.projectedDelta')}</div>
              <div
                className={cn(
                  'num text-[18px] font-bold',
                  retainedDeltaUsd > 0
                    ? 'text-z-up'
                    : retainedDeltaUsd < 0
                      ? 'text-z-down'
                      : 'text-z-muted'
                )}
              >
                {retainedDeltaUsd > 0 ? '+' : ''}
                {retainedDeltaUsd.toLocaleString('en-US', {
                  minimumFractionDigits: 2,
                  maximumFractionDigits: 2
                })}{' '}
                {currency}
              </div>
            </div>
          </div>

          <Slider
            value={[simulatedRate]}
            min={SIMULATOR_MIN_RATE}
            max={SIMULATOR_MAX_RATE}
            step={SIMULATOR_STEP_RATE}
            aria-label={t('dealMargin.sliderAria')}
            onValueChange={([next]) => {
              if (typeof next === 'number') setSimulatedRate(next);
            }}
          />

          <div className='flex flex-wrap items-center justify-between gap-2 pt-1'>
            <span className='text-z-muted text-[11.5px]'>
              {t('dealMargin.keptMarginHint', { pct: 100 - simulatedRate })}
            </span>
            <div className='flex items-center gap-2'>
              {activeBranch && (
                <ZButton variant='soft' size='sm' onClick={() => onAskBranch(activeBranch)}>
                  <Icons.zAiAgent size={13} />
                  {t('branches.analyzeCta')}
                </ZButton>
              )}
              <ZButton asChild variant='default' size='sm'>
                <Link
                  href={
                    isF0 && activeBranch
                      ? `${ROUTES.DASHBOARD.NETWORK}?node=${encodeURIComponent(activeBranch.id)}`
                      : ROUTES.DASHBOARD.NETWORK
                  }
                >
                  {t('dealMargin.applyOnNetwork')}
                  <Icons.zChevronRight size={13} />
                </Link>
              </ZButton>
            </div>
          </div>
        </div>

        <ZTable wrapperClassName='-mx-6'>
          <thead>
            <tr>
              <ZTh>{t('branches.colBranch')}</ZTh>
              <ZTh align='right'>{isF0 ? 'R1' : 'R2'}</ZTh>
              <ZTh align='right'>{t('dealMargin.colMargin')}</ZTh>
              <ZTh align='right'>{t('branches.colVolume')}</ZTh>
              <ZTh align='right'>
                {t(isF0 ? 'branches.colBranchCommission' : 'branches.colCommission')}
              </ZTh>
              <ZTh>{t('dealMargin.colStatus')}</ZTh>
            </tr>
          </thead>
          <tbody>
            {branches.map((branch) => {
              const isSelected = activeBranch?.id === branch.id;
              const rate = isF0 ? branch.r1Rate : branch.r2Rate;
              return (
                <tr
                  key={branch.id}
                  onClick={() => setSelectedId(branch.id)}
                  className={cn(
                    'cursor-pointer transition-colors',
                    isSelected && 'bg-z-primary-softer [&>td]:bg-transparent'
                  )}
                >
                  <ZTd>
                    <div className='flex flex-col'>
                      <span className='text-z-fg font-semibold'>{branch.name}</span>
                      <span className={cn(zText.mono, 'text-z-muted text-[11px]')}>
                        {branch.code} · {branch.role}
                      </span>
                    </div>
                  </ZTd>
                  <ZTd align='right'>{rate !== null ? `${rate}%` : '—'}</ZTd>
                  <ZTd align='right' className='text-z-up font-medium'>
                    {branch.spreadMarginPct !== null ? `${branch.spreadMarginPct}%` : '—'}
                  </ZTd>
                  <ZTd align='right'>{branch.volumeLots.toFixed(2)}</ZTd>
                  <ZTd align='right' className='font-semibold'>
                    {branch.commissionUsd.toFixed(2)} {currency}
                  </ZTd>
                  <ZTd>
                    <ZPill tone={FLAG_TONE_MAP[branch.efficiencyFlag]}>
                      {t(`dealMargin.flags.${branch.efficiencyFlag}`)}
                    </ZPill>
                  </ZTd>
                </tr>
              );
            })}
          </tbody>
        </ZTable>
      </ZCardBody>
    </ZCard>
  );
}
