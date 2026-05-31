'use client';

import React from 'react';
import { LeftMetrics } from './left-metrics';
import { ReferralCodeCard } from './referral-code-card';
import { TransactionTable } from './transaction-table';

interface TierChildrenViewProps {
  selectedExchangeId: string;
  referralCode: string | null;
  selectedNodeId: string | undefined;
  selectedNodeLabel: string | undefined;
}

export function TierChildrenView({
  selectedExchangeId,
  referralCode,
  selectedNodeId,
  selectedNodeLabel
}: TierChildrenViewProps) {
  return (
    <div className='grid grid-cols-1 lg:grid-cols-12 gap-6 items-start'>
      {/* Full-width container for F2 Tier */}
      <div className='lg:col-span-12 space-y-6'>
        <div className='grid grid-cols-1 md:grid-cols-3 gap-6 items-start'>
          <div className='md:col-span-1'>
            {/* Referral Code Card */}
            <ReferralCodeCard tier='F2' referralCode={referralCode} />
          </div>
          <div className='md:col-span-2'>
            <LeftMetrics
              tier='F2'
              selectedNodeId={selectedNodeId}
              selectedNodeLabel={selectedNodeLabel}
              selectedExchangeId={selectedExchangeId}
              referralCode={referralCode}
            />
          </div>
        </div>

        {/* Individual Personal Transaction Table */}
        <div className='w-full'>
          <TransactionTable
            selectedExchangeId={selectedExchangeId}
            selectedNodeId={selectedNodeId}
            selectedNodeLabel={selectedNodeLabel}
          />
        </div>
      </div>
    </div>
  );
}
