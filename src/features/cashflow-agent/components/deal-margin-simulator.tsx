'use client';

import { useTranslations } from 'next-intl';
import { Icons } from '@/components/icons';
import { ZCard, ZCardBody, ZCardHeader, ZPill } from '@/components/zentrix/primitives';
import type { PersonaTier } from '@/lib/view-persona';
import type { DownlineCashflowNode } from '../types';
import { useBranchTotals } from '../use-branch-totals';
import { useDealSimulation } from '../use-deal-simulation';
import { DealBranchTable } from './deal-branch-table';
import { DealSimulationPanel } from './deal-simulation-panel';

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
  const totals = useBranchTotals(tier);
  const simulation = useDealSimulation({ tier, branches, viewerR2Rate, totals });
  const { isF0, activeBranch, selectBranch } = simulation;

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
        <DealSimulationPanel
          simulation={simulation}
          currency={currency}
          onAskBranch={onAskBranch}
        />
        <DealBranchTable
          branches={branches}
          activeId={activeBranch?.id}
          isF0={isF0}
          currency={currency}
          onSelect={selectBranch}
        />
      </ZCardBody>
    </ZCard>
  );
}
