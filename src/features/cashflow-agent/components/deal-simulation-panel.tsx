import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { Icons } from '@/components/icons';
import { Slider } from '@/components/ui/slider';
import { ZButton } from '@/components/zentrix/primitives';
import { ROUTES } from '@/config/routes';
import { formatAmount, formatSigned } from '@/lib/format-number';
import { cn } from '@/lib/utils';
import { SIMULATOR_MAX_RATE, SIMULATOR_MIN_RATE, SIMULATOR_STEP_RATE } from '../constants';
import { networkNodeHref } from '../trade-flow';
import type { DownlineCashflowNode } from '../types';
import type { DealSimulation } from '../use-deal-simulation';
import { AskAiButton } from './ask-ai-button';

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
  const t = useTranslations('cashflowAgent.dealMargin');
  const {
    isF0,
    activeBranch,
    currentRate,
    simulatedRate,
    setSimulatedRate,
    total,
    retainedDeltaUsd
  } = simulation;
  const base = isF0 ? 'total' : 'branch';
  const isChanged = simulatedRate !== (currentRate ?? 0);

  return (
    <div className='border-z-line-soft bg-z-sunken flex flex-col gap-3 rounded-2xl border p-4'>
      <div className='flex flex-wrap items-end justify-between gap-2'>
        <div>
          <div className='text-z-muted text-[12px]'>
            {isF0 ? t('rateOfBranch', { name: activeBranch?.name ?? '—' }) : t('rateOfTraders')}
          </div>
          <div className='mt-0.5 flex flex-wrap items-baseline gap-x-2'>
            <span className='num text-z-fg text-[22px] font-bold'>{simulatedRate}%</span>
            <span className='text-z-muted text-[12px]'>
              {t('base', { base })}
              {currentRate === null && ` · ${t('noCurrentRate')}`}
              {currentRate !== null && isChanged && ` · ${t('currentRate', { rate: currentRate })}`}
            </span>
          </div>
        </div>
        {isChanged && (
          <div className='min-[701px]:text-right'>
            <div className='text-z-muted text-[12px]'>
              {t(simulatedRate > (currentRate ?? 0) ? 'youKeepLess' : 'youKeepMore')}
            </div>
            <div
              className={cn(
                'num text-z-muted text-[18px] font-bold',
                retainedDeltaUsd !== null && retainedDeltaUsd > 0 && 'text-z-up-text',
                retainedDeltaUsd !== null && retainedDeltaUsd < 0 && 'text-z-down-text'
              )}
            >
              {retainedDeltaUsd === null ? '—' : `${formatSigned(retainedDeltaUsd)} ${currency}`}
            </div>
          </div>
        )}
      </div>

      <Slider
        value={[simulatedRate]}
        min={SIMULATOR_MIN_RATE}
        max={SIMULATOR_MAX_RATE}
        step={SIMULATOR_STEP_RATE}
        aria-label={t('sliderAria')}
        onValueChange={([next]) => {
          if (typeof next === 'number') setSimulatedRate(next);
        }}
      />

      <div className='flex flex-wrap items-center justify-between gap-2 pt-1'>
        <span className='text-z-muted min-w-0 text-[11.5px]'>
          {total === null
            ? t('totalUnknown', { base })
            : t('totalHint', { base, amount: formatAmount(total), currency })}
        </span>
        <div className='ml-auto flex items-center gap-2'>
          {/* The rate of an F1 is not about one person */}
          {isF0 && activeBranch && (
            <AskAiButton topic={activeBranch.name} onClick={() => onAskBranch(activeBranch)} />
          )}
          <ZButton asChild size='sm'>
            <Link
              href={
                isF0 && activeBranch ? networkNodeHref(activeBranch.id) : ROUTES.DASHBOARD.NETWORK
              }
            >
              {t('applyOnNetwork')}
              <Icons.zChevronRight size={13} />
            </Link>
          </ZButton>
        </div>
      </div>
    </div>
  );
}
