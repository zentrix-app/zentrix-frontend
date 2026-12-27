import { useTranslations } from 'next-intl';
import { ZPill, ZTable, ZTd, ZTh, type ZTone } from '@/components/zentrix/primitives';
import { formatAmount, formatPercent } from '@/lib/format-number';
import { cn } from '@/lib/utils';
import { DealEfficiencyFlag } from '../enums';
import type { DownlineCashflowNode } from '../types';

// A balanced person needs no remark
const FLAG_TONE_MAP: Partial<Record<DealEfficiencyFlag, ZTone>> = {
  [DealEfficiencyFlag.TOP_PERFORMER]: 'up',
  [DealEfficiencyFlag.HIGH_RATE_LOW_VOL]: 'warn',
  [DealEfficiencyFlag.NO_DEAL]: 'info'
};

// With fewer people, or the same remark for all, the amounts already say it
const MIN_PEOPLE_FOR_REMARKS = 3;

const UNKNOWN = '—';
// Phones keep who and how much; the remark moves under the name
const WIDE_ONLY = 'max-[700px]:hidden';
const PHONE_ONLY = 'min-[701px]:hidden';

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
  const t = useTranslations('cashflowAgent.dealMargin');
  const showRemarks =
    branches.length >= MIN_PEOPLE_FOR_REMARKS &&
    branches.some((branch) => branch.efficiencyFlag !== branches[0].efficiencyFlag);

  function renderFlag(flag: DealEfficiencyFlag, className?: string) {
    const tone = FLAG_TONE_MAP[flag];
    return (
      tone && (
        <ZPill tone={tone} className={className}>
          {t(`flags.${flag}`)}
        </ZPill>
      )
    );
  }

  return (
    <ZTable wrapperClassName='-mx-6 max-[700px]:-mx-4'>
      <thead>
        <tr>
          <ZTh>{t('colPerson')}</ZTh>
          {/* An F1 gives everybody the same rate */}
          {isF0 && (
            <ZTh align='right' className={WIDE_ONLY}>
              {t('colRate')}
            </ZTh>
          )}
          <ZTh align='right' className={WIDE_ONLY}>
            {t('colLots')}
          </ZTh>
          <ZTh align='right'>{t('colYours', { currency })}</ZTh>
          {showRemarks && <ZTh className={WIDE_ONLY}>{t('colRemark')}</ZTh>}
        </tr>
      </thead>
      <tbody>
        {branches.map((branch) => {
          const nameClass = 'text-z-fg block max-w-full truncate font-semibold';
          return (
            <tr
              key={branch.id}
              onClick={isF0 ? () => onSelect(branch.id) : undefined}
              className={cn(
                isF0 && 'cursor-pointer transition-colors',
                isF0 && activeId === branch.id && 'bg-z-primary-softer [&>td]:bg-transparent'
              )}
            >
              <ZTd className='w-full max-w-0'>
                {isF0 ? (
                  <button
                    type='button'
                    aria-pressed={activeId === branch.id}
                    className={cn(
                      nameClass,
                      'focus-visible:outline-z-primary cursor-pointer rounded-lg text-left focus-visible:outline-2'
                    )}
                  >
                    {branch.name}
                  </button>
                ) : (
                  <span className={nameClass}>{branch.name}</span>
                )}
                {showRemarks && renderFlag(branch.efficiencyFlag, cn(PHONE_ONLY, 'mt-1'))}
              </ZTd>
              {isF0 && (
                <ZTd align='right' className={WIDE_ONLY}>
                  {branch.r1Rate === null ? UNKNOWN : formatPercent(branch.r1Rate)}
                </ZTd>
              )}
              <ZTd align='right' className={WIDE_ONLY}>
                {formatAmount(branch.volumeLots)}
              </ZTd>
              <ZTd align='right' className='text-z-primary-text font-semibold'>
                {branch.viewerUsd === null ? UNKNOWN : formatAmount(branch.viewerUsd)}
              </ZTd>
              {showRemarks && <ZTd className={WIDE_ONLY}>{renderFlag(branch.efficiencyFlag)}</ZTd>}
            </tr>
          );
        })}
      </tbody>
    </ZTable>
  );
}
