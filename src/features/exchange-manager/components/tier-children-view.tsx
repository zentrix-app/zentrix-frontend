import { NoAgentNotice } from '@/features/home/components/no-agent-notice';
import { Tier } from '../types';
import { LeftMetrics } from './left-metrics';
import { TransactionTable } from './transaction-table';

interface TierChildrenViewProps {
  selectedExchangeId: string;
  hasNoAgent: boolean;
  selectedNodeId: string | undefined;
  selectedNodeLabel: string | undefined;
}

export function TierChildrenView({
  selectedExchangeId,
  hasNoAgent,
  selectedNodeId,
  selectedNodeLabel
}: TierChildrenViewProps) {
  return (
    <div className='space-y-6'>
      {hasNoAgent && <NoAgentNotice />}
      <LeftMetrics
        tier={Tier.F2}
        selectedNodeId={selectedNodeId}
        selectedNodeLabel={selectedNodeLabel}
        selectedExchangeId={selectedExchangeId}
      />
      <TransactionTable selectedExchangeId={selectedExchangeId} selectedNodeId={selectedNodeId} />
    </div>
  );
}
