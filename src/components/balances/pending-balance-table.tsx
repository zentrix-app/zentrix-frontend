'use client';

import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { TierBadge } from '@/components/flow/tier-badge';
import { ExpiryCountdown } from '@/components/balances/expiry-countdown';
import type { PendingBalance } from '@/lib/types/balance';

interface PendingBalanceTableProps {
  balances: PendingBalance[];
}

export function PendingBalanceTable({ balances }: PendingBalanceTableProps) {
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Wallet</TableHead>
          <TableHead>Broker</TableHead>
          <TableHead>Tier</TableHead>
          <TableHead className="text-right">Pending Count</TableHead>
          <TableHead className="text-right">Total Net</TableHead>
          <TableHead>Next Expiry</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {balances.map((balance) => (
          <TableRow key={balance.walletAddress}>
            <TableCell className="font-mono text-xs">{balance.walletAddress.slice(0, 10)}...</TableCell>
            <TableCell>{balance.brokerName}</TableCell>
            <TableCell>
              <TierBadge tier={balance.tier} />
            </TableCell>
            <TableCell className="text-right">{balance.pendingCount}</TableCell>
            <TableCell className="text-right font-medium">${balance.totalNet.toLocaleString()}</TableCell>
            <TableCell>
              <ExpiryCountdown expiryDate={balance.nextExpiry} />
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}