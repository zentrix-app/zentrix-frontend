import { useTranslations } from 'next-intl';
import { MoneySplit, type MoneySplitPart } from '@/components/zentrix/money-split';
import { formatAmount } from '@/lib/format-number';
import { PersonaTier } from '@/lib/view-persona';
import type { EarningsSum } from '../earnings-types';

interface EarningsSplitProps {
  role: PersonaTier;
  sum: EarningsSum;
}

const ONE_CENT = 0.01;

/** One line per person: an F0 shares out the broker's payment, an F1 what the branch received. */
export function EarningsSplit({ role, sum }: EarningsSplitProps) {
  const t = useTranslations('trade.earnings');
  const isMaster = role === PersonaTier.F0;
  const total = isMaster ? sum.total : sum.branch;
  const others: MoneySplitPart[] = [
    { key: 'agent', label: t('agent'), amount: isMaster ? sum.agent : 0, tone: 'agent' },
    { key: 'trader', label: t('trader'), amount: sum.trader, tone: 'trader' }
  ];
  const parts: MoneySplitPart[] = [
    { key: 'you', label: t('you'), amount: sum.mine, tone: 'you' },
    ...others.filter((part) => part.amount !== 0)
  ];

  // A member who changed roles was paid in both; such parts say nothing about this total
  const rest = parts.reduce((left, part) => left - part.amount, total);
  if (Math.abs(rest) >= ONE_CENT) return null;

  return (
    <div className='bg-z-sunken min-w-0 self-start rounded-2xl p-4'>
      <MoneySplit
        totalLabel={
          isMaster
            ? t('brokerPaid')
            : `${t('branchReceived')} · ${t('ofBroker', { total: formatAmount(sum.total) })}`
        }
        total={total}
        parts={parts}
      />
    </div>
  );
}
