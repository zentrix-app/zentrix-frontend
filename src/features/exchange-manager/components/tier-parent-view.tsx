'use client';

import { LeftMetrics } from './left-metrics';
import { ReferralCodeCard } from './referral-code-card';
import { TransactionTable } from './transaction-table';
import { TreeDiagram } from './tree-diagram';

interface TierParentViewProps {
  selectedExchangeId: string;
  selectedNodeId: string | undefined;
  selectedNodeLabel: string | undefined;
  onSelectNode: (id: string | undefined, label: string | undefined) => void;
  referralCode: string | null;
  tier: 'F0' | 'F1';
}

export function TierParentView({
  selectedExchangeId,
  selectedNodeId,
  selectedNodeLabel,
  onSelectNode,
  referralCode,
  tier
}: TierParentViewProps) {
  const isF2Selected = selectedNodeId?.startsWith('F2');

  return (
    <div className='grid grid-cols-1 lg:grid-cols-12 gap-6 items-start'>
      {/* Left Column: Stats & Transaction reports */}
      <div className='lg:col-span-3 space-y-6'>
        {/* Referral Code Card */}
        <ReferralCodeCard tier={tier} referralCode={referralCode} />

        <LeftMetrics
          tier={tier}
          selectedNodeId={selectedNodeId}
          selectedNodeLabel={selectedNodeLabel}
          selectedExchangeId={selectedExchangeId}
          onSelectNode={onSelectNode}
          referralCode={referralCode}
        />
      </div>

      {/* Right Column: React Flow Graph Diagram & Transaction Table */}
      <div className='lg:col-span-9 space-y-4'>
        <TreeDiagram
          tier={tier}
          selectedExchangeId={selectedExchangeId}
          onSelectNode={onSelectNode}
          selectedNodeId={selectedNodeId}
        />

        {isF2Selected && (
          <TransactionTable
            selectedExchangeId={selectedExchangeId}
            selectedNodeId={selectedNodeId}
            selectedNodeLabel={selectedNodeLabel}
          />
        )}
      </div>
    </div>
  );
}
