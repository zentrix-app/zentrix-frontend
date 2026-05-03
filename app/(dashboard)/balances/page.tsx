'use client';

import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardFooter } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useRebates } from '@/lib/hooks/use-rebates';
import { requestWithdrawal } from '@/lib/services/rebate-service';
import { useAuthStore } from '@/lib/stores/auth-store';
import { formatCurrency } from '@/lib/utils/format-currency';
import { Skeleton } from '@/components/ui/skeleton';

export default function BalancesPage() {
  const { summary, isLoading, error } = useRebates();
  const { user } = useAuthStore();
  const token = (user as unknown as { token?: string })?.token;

  const [withdrawAmount, setWithdrawAmount] = useState('');
  const [withdrawError, setWithdrawError] = useState('');
  const [withdrawSuccess, setWithdrawSuccess] = useState('');
  const [isWithdrawing, setIsWithdrawing] = useState(false);

  async function handleWithdraw() {
    if (!token) return;
    setWithdrawError('');
    setWithdrawSuccess('');

    const amount = parseFloat(withdrawAmount);
    if (isNaN(amount) || amount <= 0) {
      setWithdrawError('Please enter a valid amount');
      return;
    }

    setIsWithdrawing(true);
    try {
      const result = await requestWithdrawal(token, amount);
      setWithdrawSuccess(result.message);
      setWithdrawAmount('');
    } catch (err) {
      setWithdrawError(err instanceof Error ? err.message : 'Withdrawal failed');
    } finally {
      setIsWithdrawing(false);
    }
  }

  if (error) {
    return (
      <div className="p-6">
        <div className="bg-danger/10 text-danger p-4 rounded-lg">{error}</div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-text">Balances</h1>
        <p className="text-text-muted">View your balance history and withdrawals</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card>
          <CardContent className="p-6">
            <p className="text-sm font-medium text-text-muted">Pending</p>
            {isLoading ? (
              <Skeleton className="h-8 w-24 mt-1" />
            ) : (
              <p className="text-2xl font-bold text-warning mt-1">
                {formatCurrency(summary?.totalPending || 0)}
              </p>
            )}
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-6">
            <p className="text-sm font-medium text-text-muted">Approved</p>
            {isLoading ? (
              <Skeleton className="h-8 w-24 mt-1" />
            ) : (
              <p className="text-2xl font-bold text-success mt-1">
                {formatCurrency(summary?.totalApproved || 0)}
              </p>
            )}
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-6">
            <p className="text-sm font-medium text-text-muted">Paid</p>
            {isLoading ? (
              <Skeleton className="h-8 w-24 mt-1" />
            ) : (
              <p className="text-2xl font-bold text-primary mt-1">
                {formatCurrency(summary?.totalPaid || 0)}
              </p>
            )}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Request Withdrawal</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {withdrawError && (
            <div className="p-3 bg-danger/10 text-danger text-sm rounded-lg">
              {withdrawError}
            </div>
          )}
          {withdrawSuccess && (
            <div className="p-3 bg-success/10 text-success text-sm rounded-lg">
              {withdrawSuccess}
            </div>
          )}
          <div className="flex gap-4">
            <Input
              type="number"
              placeholder="Enter amount"
              value={withdrawAmount}
              onChange={(e) => setWithdrawAmount(e.target.value)}
              min="0"
              step="0.01"
            />
            <Button
              onClick={handleWithdraw}
              isLoading={isWithdrawing}
              disabled={!token}
            >
              Withdraw
            </Button>
          </div>
        </CardContent>
        <CardFooter>
          <p className="text-xs text-text-subtle">
            Withdrawals are processed within 2-3 business days.
          </p>
        </CardFooter>
      </Card>
    </div>
  );
}