'use client';

import { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Icons } from '@/components/icons';
import { useQuery } from '@tanstack/react-query';

interface TreeNodeData {
  id?: string;
  name?: string;
  tier?: string;
  rate?: number;
  referralCode?: string;
  children?: TreeNodeData[];
}

export default function AdminTreePage() {
  const [tenantId, setTenantId] = useState('00000000-0000-0000-0000-000000005101');
  const [tenantUserId, setTenantUserId] = useState('00000000-0000-0000-0000-000000005201');
  const [queryKeyParams, setQueryKeyParams] = useState({ tenantId, tenantUserId });

  const {
    data: treeData,
    isLoading,
    refetch
  } = useQuery<TreeNodeData | null>({
    queryKey: ['admin', 'tree', queryKeyParams.tenantId, queryKeyParams.tenantUserId],
    queryFn: async () => {
      const res = await fetch(
        `/api/wallet/tree/${queryKeyParams.tenantId}/${queryKeyParams.tenantUserId}`
      );
      if (!res.ok) {
        return null;
      }
      const json = await res.json().catch(() => null);
      return json?.data || null;
    },
    enabled: !!queryKeyParams.tenantId && !!queryKeyParams.tenantUserId
  });

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    setQueryKeyParams({ tenantId, tenantUserId });
  };

  return (
    <div className='max-w-6xl mx-auto space-y-6 animate-in fade-in duration-300'>
      {/* Header */}
      <div className='flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-border/30'>
        <div>
          <h1 className='text-2xl font-black uppercase tracking-tight text-foreground'>
            Thanh Tra Cây Affiliate Toàn Hệ Thống
          </h1>
          <p className='text-xs text-muted-foreground mt-0.5'>
            Kiểm tra cấu trúc phân tầng đại lý F0/F1/F2 của mọi đối tác sàn không giới hạn phạm vi.
          </p>
        </div>
      </div>

      {/* Query Bar */}
      <Card className='bg-card/40 border border-border/50 rounded-2xl p-4'>
        <form onSubmit={handleSearch} className='grid grid-cols-1 md:grid-cols-12 gap-3 items-end'>
          <div className='md:col-span-5 space-y-1'>
            <label
              htmlFor='admin-tree-tenant-id'
              className='text-xs font-bold text-muted-foreground uppercase'
            >
              Tenant ID
            </label>
            <input
              id='admin-tree-tenant-id'
              type='text'
              value={tenantId}
              onChange={(e) => setTenantId(e.target.value)}
              className='w-full bg-muted/20 border border-border/50 rounded-xl px-3 py-2 text-xs font-mono text-foreground focus:outline-none focus:ring-1 focus:ring-primary'
              placeholder='00000000-0000-0000-0000-000000005101'
            />
          </div>
          <div className='md:col-span-5 space-y-1'>
            <label
              htmlFor='admin-tree-user-id'
              className='text-xs font-bold text-muted-foreground uppercase'
            >
              Tenant User ID
            </label>
            <input
              id='admin-tree-user-id'
              type='text'
              value={tenantUserId}
              onChange={(e) => setTenantUserId(e.target.value)}
              className='w-full bg-muted/20 border border-border/50 rounded-xl px-3 py-2 text-xs font-mono text-foreground focus:outline-none focus:ring-1 focus:ring-primary'
              placeholder='00000000-0000-0000-0000-000000005201'
            />
          </div>
          <div className='md:col-span-2'>
            <Button
              type='submit'
              disabled={isLoading}
              className='w-full h-9 rounded-xl font-black text-xs gap-1.5'
            >
              {isLoading ? (
                <Icons.spinner className='size-3.5 animate-spin' />
              ) : (
                <Icons.search className='size-3.5' />
              )}
              <span>Tra Cứu</span>
            </Button>
          </div>
        </form>
      </Card>

      {/* Tree Visualization Card */}
      <Card className='bg-card/40 border border-border/50 rounded-2xl shadow-xl overflow-hidden'>
        <CardHeader className='pb-3 border-b border-border/20'>
          <div className='flex items-center justify-between'>
            <div className='space-y-0.5'>
              <CardTitle className='text-base font-black text-foreground'>
                Kết Quả Phân Cấp Mạng Lưới
              </CardTitle>
              <CardDescription className='text-xs text-muted-foreground'>
                Dữ liệu phân tầng từ `wallet-svc` cho tenant được chỉ định.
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

        <CardContent className='p-6'>
          {isLoading ? (
            <div className='p-12 text-center text-muted-foreground text-sm flex flex-col items-center gap-2'>
              <Icons.spinner className='size-6 animate-spin text-primary' />
              <span>Đang truy xuất cấu trúc phân tầng...</span>
            </div>
          ) : treeData ? (
            <div className='p-4 rounded-xl bg-muted/20 border border-border/40 font-mono text-xs overflow-x-auto custom-scrollbar space-y-3'>
              <div className='flex items-center gap-2 text-primary font-bold'>
                <Icons.shieldCheck className='size-4' />
                <span>Node Gốc: {treeData.name || treeData.id || 'Master IB'}</span>
                {treeData.tier && (
                  <span className='px-2 py-0.5 rounded bg-primary/20 text-[10px] text-primary'>
                    {treeData.tier}
                  </span>
                )}
              </div>
              <pre className='text-[11px] text-muted-foreground whitespace-pre-wrap'>
                {JSON.stringify(treeData, null, 2)}
              </pre>
            </div>
          ) : (
            <div className='p-8 rounded-xl bg-muted/10 border border-dashed border-border/40 text-center text-xs text-muted-foreground space-y-2'>
              <Icons.history className='size-8 mx-auto text-muted-foreground/40' />
              <p>Chưa có dữ liệu cây phân tầng cho ID đã nhập hoặc node chưa được liên kết.</p>
              <p className='text-[10px] font-mono'>
                Thử với Tenant Sim:{' '}
                <span className='text-primary font-bold'>00000000-0000-0000-0000-000000005101</span>
              </p>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
