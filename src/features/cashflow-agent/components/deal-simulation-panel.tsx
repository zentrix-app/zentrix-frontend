import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { Icons } from '@/components/icons';
import { Slider } from '@/components/ui/slider';
import { ZButton } from '@/components/zentrix/primitives';
import { ROUTES } from '@/config/routes';
import { MISSING_VALUE } from '@/features/network/constants';
import { formatAmount } from '@/lib/format-number';
import { cn } from '@/lib/utils';
import { SIMULATOR_MAX_RATE, SIMULATOR_MIN_RATE, SIMULATOR_STEP_RATE } from '../constants';
import { networkNodeHref } from '../trade-flow';
import type { DownlineCashflowNode } from '../types';
import type { DealSimulation } from '../use-deal-simulation';

interface DealSimulationPanelProps {
  simulation: DealSimulation;
  currency: string;
  onAskBranch: (branch: DownlineCashflowNode) => void;
}

export function DealSimulationPanel({
  simulation,
  currency,
  onAskBranch
}: DealSimulationPanelProps) {
  const t = useTranslations('cashflowAgent');
  const { isF0, activeBranch, currentRate, simulatedRate, setSimulatedRate, retainedDeltaUsd } =
    simulation;
  const delta = retainedDeltaUsd ?? 0;

  return (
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
              {t('dealMargin.currentRateLabel', { rate: currentRate ?? 0 })}
            </span>
          </div>
        </div>

        <div className='text-right'>
          <div className='text-z-muted text-[11.5px]'>{t('dealMargin.projectedDelta')}</div>
          <div
            className={cn(
              'num text-z-muted text-[18px] font-bold',
              delta > 0 && 'text-z-up',
              delta < 0 && 'text-z-down'
            )}
          >
            {delta > 0 ? '+' : ''}
            {retainedDeltaUsd === null
              ? MISSING_VALUE
              : `${formatAmount(retainedDeltaUsd)} ${currency}`}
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
        <div className='flex flex-wrap items-center gap-2 max-[700px]:w-full'>
          {activeBranch && (
            <ZButton
              variant='soft'
              size='sm'
              className='max-[700px]:flex-1'
              onClick={() => onAskBranch(activeBranch)}
            >
              <Icons.zAiAgent size={13} />
              {t('branches.analyzeCta')}
            </ZButton>
          )}
          <ZButton asChild variant='default' size='sm' className='max-[700px]:flex-1'>
            <Link
              href={
                isF0 && activeBranch ? networkNodeHref(activeBranch.id) : ROUTES.DASHBOARD.NETWORK
              }
            >
              {t('dealMargin.applyOnNetwork')}
              <Icons.zChevronRight size={13} />
            </Link>
          </ZButton>
        </div>
      </div>
    </div>
  );
}
