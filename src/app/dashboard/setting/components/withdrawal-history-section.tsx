'use client';

import * as React from 'react';
import { Icons } from '@/components/icons';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { PayoutStatusBadge } from '@/features/payout/components/payout-status-badge';
import { TxHashLink } from '@/features/payout/components/tx-hash-link';
import type { WithdrawalRecordDto } from '@/features/wallet/api/types';
import { formatCurrency } from '@/lib/utils';

interface WithdrawalHistorySectionProps {
  history: WithdrawalRecordDto[];
}

export function WithdrawalHistorySection({ history }: WithdrawalHistorySectionProps) {
  return (
    <Card className='bg-card/40 border border-border/50 shadow-xl backdrop-blur-md rounded-2xl relative overflow-hidden h-full flex flex-col'>
      <div className='absolute top-0 right-0 w-32 h-32 bg-blue-500/5 rounded-full blur-3xl -translate-y-1/2 translate-x-1/2 animate-pulse' />

      <CardHeader className='pb-4 border-b border-border/20 shrink-0'>
        <div className='flex items-center gap-3'>
          <div className='size-11 rounded-xl bg-blue-500/10 border border-blue-500/20 flex items-center justify-center text-blue-400 shrink-0 shadow-lg shadow-blue-500/5'>
            <Icons.history className='size-5.5' />
          </div>
          <div className='space-y-0.5'>
            <CardTitle className='text-base font-black text-foreground'>
              Lịch Sử In Phiếu Lệnh Rút File & On-chain
            </CardTitle>
            <CardDescription className='text-xs text-muted-foreground'>
              Chi tiết các giao dịch thanh khoản thực tế, tích hợp trực tiếp mã TxHash.
            </CardDescription>
          </div>
        </div>
      </CardHeader>

      {/* History rows rendered from React Query state */}
      <CardContent className='p-0 flex-1 overflow-y-auto max-h-[640px] custom-scrollbar divide-y divide-border/15'>
        {history.length === 0 ? (
          <div className='p-8 text-center text-muted-foreground'>
            Chưa có lịch sử giao dịch rút tiền nào.
          </div>
        ) : (
          history.map((record) => (
            <div
              key={record.id}
              className='flex items-center justify-between py-4 px-6 hover:bg-muted/15 transition-all duration-150 group gap-4 text-base'
            >
              {/* Segment A: ID Badge & Amount */}
              <div className='flex items-center gap-3 shrink-0'>
                <span className='text-xs font-black font-mono px-2 py-1 rounded bg-muted border border-border/40 text-muted-foreground uppercase leading-none shadow-sm'>
                  {record.id}
                </span>
                <h4 className='font-black text-[#ff2e93] font-mono text-base leading-none shrink-0'>
                  -{formatCurrency(record.amount, { maximumFractionDigits: 2 })}
                </h4>
              </div>

              {/* Segment B: On-chain TxHash & Explorer Actions */}
              <div className='flex-1 flex items-center justify-center min-w-0'>
                {record.txHash && <TxHashLink hash={record.txHash} />}
              </div>

              {/* Segment C: Status Badge */}
              <div className='shrink-0 flex items-center justify-end'>
                <PayoutStatusBadge status={record.status} />
              </div>
            </div>
          ))
        )}
      </CardContent>
    </Card>
  );
}
