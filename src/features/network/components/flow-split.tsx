import { useTranslations } from 'next-intl';
import { MoneySplit } from '@/components/zentrix/money-split';
import type { MoneyFlow } from '../types';

interface NetworkFlowSplitProps {
  flow: MoneyFlow;
  totalLabel: string;
  agentName: string;
}

/** F0 view: what the broker paid = the F0's part + the F1's part + the traders' part. */
export function NetworkFlowSplit({ flow, totalLabel, agentName }: NetworkFlowSplitProps) {
  const t = useTranslations('network.flow');
  return (
    <MoneySplit
      totalLabel={totalLabel}
      total={flow.total}
      parts={[
        { key: 'you', label: t('youKeep'), amount: flow.mine, tone: 'you' },
        {
          key: 'agent',
          label: t('agentKeeps', { name: agentName }),
          amount: flow.agent,
          tone: 'agent'
        },
        { key: 'trader', label: t('traderGets'), amount: flow.trader, tone: 'trader' }
      ]}
    />
  );
}
