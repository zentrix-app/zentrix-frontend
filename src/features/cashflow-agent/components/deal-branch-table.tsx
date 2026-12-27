import { useTranslations } from 'next-intl';
import { ZPill, ZTable, ZTd, ZTh, zText, type ZTone } from '@/components/zentrix/primitives';
import { MISSING_VALUE } from '@/features/network/constants';
import { cn } from '@/lib/utils';
import { DealEfficiencyFlag } from '../enums';
import type { DownlineCashflowNode } from '../types';

const FLAG_TONE_MAP: Record<DealEfficiencyFlag, ZTone> = {
  [DealEfficiencyFlag.TOP_PERFORMER]: 'up',
  [DealEfficiencyFlag.HIGH_RATE_LOW_VOL]: 'warn',
  [DealEfficiencyFlag.NO_DEAL]: 'info',
  [DealEfficiencyFlag.BALANCED]: 'neu'
};

const percentOrDash = (value: number | null) => (value === null ? MISSING_VALUE : `${value}%`);

interface DealBranchTableProps {
  branches: DownlineCashflowNode[];
  activeId?: string;
  isF0: boolean;
  currency: string;
  onSelect: (branchId: string) => void;
}

export function DealBranchTable({
  branches,
  activeId,
  isF0,
  currency,
  onSelect
}: DealBranchTableProps) {
  const t = useTranslations('cashflowAgent');

  return (
    <ZTable wrapperClassName='-mx-6 max-[700px]:-mx-4'>
      <thead>
        <tr>
          <ZTh>{t('branches.colBranch')}</ZTh>
          <ZTh align='right'>{isF0 ? 'R1' : 'R2'}</ZTh>
          <ZTh align='right'>{t('dealMargin.colMargin')}</ZTh>
          <ZTh align='right'>{t('branches.colVolume')}</ZTh>
          <ZTh align='right'>{t('branches.colCommission')}</ZTh>
          <ZTh>{t('dealMargin.colStatus')}</ZTh>
        </tr>
      </thead>
      <tbody>
        {branches.map((branch) => (
          <tr
            key={branch.id}
            onClick={() => onSelect(branch.id)}
            className={cn(
              'cursor-pointer transition-colors',
              activeId === branch.id && 'bg-z-primary-softer [&>td]:bg-transparent'
            )}
          >
            <ZTd>
              <div className='flex flex-col'>
                <span className='text-z-fg font-semibold'>{branch.name}</span>
                <span className={cn(zText.mono, 'text-z-muted text-[11px]')}>{branch.role}</span>
              </div>
            </ZTd>
            <ZTd align='right'>{percentOrDash(isF0 ? branch.r1Rate : branch.r2Rate)}</ZTd>
            <ZTd align='right' className='text-z-up font-medium'>
              {percentOrDash(branch.spreadMarginPct)}
            </ZTd>
            <ZTd align='right'>{branch.volumeLots.toFixed(2)}</ZTd>
            <ZTd align='right' className='font-semibold'>
              {branch.viewerUsd === null
                ? MISSING_VALUE
                : `${branch.viewerUsd.toFixed(2)} ${currency}`}
            </ZTd>
            <ZTd>
              <ZPill tone={FLAG_TONE_MAP[branch.efficiencyFlag]}>
                {t(`dealMargin.flags.${branch.efficiencyFlag}`)}
              </ZPill>
            </ZTd>
          </tr>
        ))}
      </tbody>
    </ZTable>
  );
}
