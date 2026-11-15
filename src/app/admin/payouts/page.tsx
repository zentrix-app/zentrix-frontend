'use client';

import { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Icons } from '@/components/icons';
import { AdminHotWalletCard } from '@/features/payout/components/admin-hot-wallet-card';
import { PayoutStatusBadge } from '@/features/payout/components/payout-status-badge';
import { TxHashLink } from '@/features/payout/components/tx-hash-link';
import { useWithdrawalsHistory } from '@/features/wallet/api/queries';
import { toast } from 'sonner';

export default function AdminPayoutsPage() {
  const { data: history = [], refetch } = useWithdrawalsHistory();
  const [processingId, setProcessingId] = useState<string | null>(null);

  // Filter pending vs completed/failed
  const pendingList = history.filter((w) => w.status === 'REQUESTED');
  const failedList = history.filter((w) => w.status === 'FAILED');

  const handleConfirm = async (id: string) => {
    setProcessingId(id);
    try {
      const res = await fetch(`/api/wallet/withdrawals/${id}/confirm`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' }
      });
      if (!res.ok) {
        const json = await res.json().catch(() => null);
        throw new Error(json?.message || 'Không thể phê duyệt lệnh rút');
      }
      toast.success(`Đã phê duyệt và kích hoạt giải ngân lệnh ${id}!`);
      refetch();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Lỗi khi phê duyệt lệnh';
      toast.error(msg);
    } finally {
      setProcessingId(null);
    }
  };

  const handleFail = async (id: string) => {
    setProcessingId(id);
    try {
      const res = await fetch(`/api/wallet/withdrawals/${id}/fail`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ reason: 'Admin rejected' })
      });
      if (!res.ok) {
        const json = await res.json().catch(() => null);
        throw new Error(json?.message || 'Không thể từ chối lệnh rút');
      }
      toast.success(`Đã từ chối lệnh ${id} và hoàn số dư cho đại lý!`);
      refetch();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Lỗi khi từ chối lệnh';
      toast.error(msg);
    } finally {
      setProcessingId(null);
    }
  };

  return (
    <div className='max-w-6xl mx-auto space-y-6 animate-in fade-in duration-300'>
      {/* Header */}
      <div className='flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-border/30'>
        <div>
          <h1 className='text-2xl font-black uppercase tracking-tight text-foreground'>
            Quản Lý Payout & Thanh Khoản On-chain
          </h1>
          <p className='text-xs text-muted-foreground mt-0.5'>
            Xác nhận lệnh giải ngân hoa hồng, kiểm soát ví nóng EVM và phát sóng lại giao dịch lỗi.
          </p>
        </div>
      </div>

      {/* 1. Hot Wallet Balance & Health Card */}
      <AdminHotWalletCard forceVisible={true} failedWithdrawals={failedList} />

      {/* 2. Operations Tabs */}
      <Tabs defaultValue='pending' className='w-full space-y-4'>
        <TabsList className='bg-muted/30 p-1 rounded-xl border border-border/40'>
          <TabsTrigger
            value='pending'
            className='text-xs font-bold gap-1.5 px-4 py-1.5 data-[state=active]:bg-primary data-[state=active]:text-primary-foreground rounded-lg'
          >
            <Icons.clock className='size-3.5' />
            <span>Chờ Phê Duyệt ({pendingList.length})</span>
          </TabsTrigger>
          <TabsTrigger
            value='all'
            className='text-xs font-bold gap-1.5 px-4 py-1.5 data-[state=active]:bg-primary data-[state=active]:text-primary-foreground rounded-lg'
          >
            <Icons.history className='size-3.5' />
            <span>Toàn Bộ Lịch Sử ({history.length})</span>
          </TabsTrigger>
        </TabsList>

        {/* Tab A: Pending Approvals */}
        <TabsContent value='pending' className='outline-none'>
          <Card className='bg-card/40 border border-border/50 rounded-2xl shadow-xl overflow-hidden'>
            <CardHeader className='pb-3 border-b border-border/20'>
              <div className='flex items-center justify-between'>
                <div className='space-y-0.5'>
                  <CardTitle className='text-base font-black text-foreground'>
                    Hàng Đợi Lệnh Rút Chờ Phê Duyệt
                  </CardTitle>
                  <CardDescription className='text-xs text-muted-foreground'>
                    Nhấn Phê Duyệt để kích hoạt PayoutWorker giải ngân token on-chain.
                  </CardDescription>
                </div>
                <Button
                  variant='ghost'
                  size='sm'
                  onClick={() => refetch()}
                  className='h-8 text-xs gap-1.5'
                >
                  <Icons.refresh className='size-3.5' />
                  Làm mới
                </Button>
              </div>
            </CardHeader>

            <CardContent className='p-0 divide-y divide-border/15'>
              {pendingList.length === 0 ? (
                <div className='p-12 text-center text-muted-foreground text-sm'>
                  <Icons.shieldCheck className='size-8 mx-auto mb-2 text-emerald-400/50' />
                  Không có lệnh rút nào đang chờ phê duyệt. Quỹ thanh khoản ở trạng thái cân bằng.
                </div>
              ) : (
                pendingList.map((item) => (
                  <div
                    key={item.id}
                    className='p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-muted/10 transition-colors'
                  >
                    <div className='space-y-1'>
                      <div className='flex items-center gap-2'>
                        <span className='font-mono text-xs font-black px-2 py-0.5 rounded bg-muted border border-border/40 text-foreground'>
                          {item.id}
                        </span>
                        <PayoutStatusBadge status={item.status} />
                      </div>
                      <div className='flex items-baseline gap-2'>
                        <span className='text-xl font-black font-mono text-primary'>
                          ${item.amount.toLocaleString()} USDT
                        </span>
                        <span className='text-xs text-muted-foreground'>
                          • Ví nhận:{' '}
                          <span className='font-mono'>{item.payoutAddress || '0x...'}</span>
                        </span>
                      </div>
                    </div>

                    <div className='flex items-center gap-2 shrink-0'>
                      <Button
                        size='sm'
                        onClick={() => handleConfirm(item.id)}
                        disabled={processingId === item.id}
                        className='h-9 rounded-xl font-black text-xs bg-emerald-500 hover:bg-emerald-600 text-black gap-1.5 shadow-sm'
                      >
                        {processingId === item.id ? (
                          <Icons.spinner className='size-3.5 animate-spin' />
                        ) : (
                          <Icons.check className='size-3.5' />
                        )}
                        <span>Phê Duyệt Giải Ngân</span>
                      </Button>
                      <Button
                        size='sm'
                        variant='outline'
                        onClick={() => handleFail(item.id)}
                        disabled={processingId === item.id}
                        className='h-9 rounded-xl font-black text-xs border-destructive/40 text-destructive hover:bg-destructive/10'
                      >
                        <Icons.close className='size-3.5' />
                        <span>Từ Chối & Hoàn Tiền</span>
                      </Button>
                    </div>
                  </div>
                ))
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Tab B: All History */}
        <TabsContent value='all' className='outline-none'>
          <Card className='bg-card/40 border border-border/50 rounded-2xl shadow-xl overflow-hidden'>
            <CardHeader className='pb-3 border-b border-border/20'>
              <CardTitle className='text-base font-black text-foreground'>
                Toàn Bộ Lịch Sử Lệnh Rút Tiền
              </CardTitle>
            </CardHeader>
            <CardContent className='p-0 divide-y divide-border/15 max-h-[500px] overflow-y-auto custom-scrollbar'>
              {history.length === 0 ? (
                <div className='p-8 text-center text-muted-foreground text-sm'>
                  Chưa có lịch sử giao dịch.
                </div>
              ) : (
                history.map((record) => (
                  <div
                    key={record.id}
                    className='p-4 flex items-center justify-between gap-4 text-xs'
                  >
                    <div className='flex items-center gap-3'>
                      <span className='font-mono font-bold px-2 py-1 rounded bg-muted/30 border border-border/30 text-muted-foreground'>
                        {record.id}
                      </span>
                      <span className='font-mono text-sm font-black text-foreground'>
                        ${record.amount.toLocaleString()} USDT
                      </span>
                    </div>

                    <div className='flex-1 flex justify-center'>
                      {record.txHash ? (
                        <TxHashLink hash={record.txHash} />
                      ) : (
                        <span className='text-muted-foreground text-[11px] font-mono'>
                          Chưa có on-chain hash
                        </span>
                      )}
                    </div>

                    <div className='shrink-0'>
                      <PayoutStatusBadge status={record.status} />
                    </div>
                  </div>
                ))
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
