'use client';

import React from 'react';
import { LeftMetrics } from './left-metrics';
import { TreeDiagram } from './tree-diagram';
import { TransactionTable } from './transaction-table';
import { CovenantConfigCard } from './covenant-config-card';
import { ReferralCodeCard } from './referral-code-card';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Icons } from '@/components/icons';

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
        />

        {/* Dynamic Covenant Covenant configuration card for F0 -> F1 */}
        {tier === 'F0' && selectedNodeId?.startsWith('F1') && selectedNodeLabel && (
          <CovenantConfigCard
            selectedNodeId={selectedNodeId}
            selectedNodeLabel={selectedNodeLabel}
          />
        )}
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
