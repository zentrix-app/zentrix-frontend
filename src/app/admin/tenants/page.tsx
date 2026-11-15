'use client';

import { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Icons } from '@/components/icons';
import { toast } from 'sonner';

interface TenantItem {
  id: string;
  code: string;
  name: string;
  status: 'ACTIVE' | 'MAINTENANCE';
  defaultRate: string;
  f0Status: string;
}

const DEFAULT_TENANTS: TenantItem[] = [
  {
    id: '00000000-0000-0000-0000-000000005101',
    code: 'sim',
    name: 'Broker Simulator (Dev)',
    status: 'ACTIVE',
    defaultRate: '40%',
    f0Status: 'Đã gán F0 Master'
  },
  {
    id: 'binance-global-tenant',
    code: 'binance',
    name: 'Binance Exchange Partner',
    status: 'ACTIVE',
    defaultRate: '35%',
    f0Status: 'Sẵn sàng cấu hình'
  },
  {
    id: 'okx-global-tenant',
    code: 'okx',
    name: 'OKX Partner Network',
    status: 'ACTIVE',
    defaultRate: '30%',
    f0Status: 'Sẵn sàng cấu hình'
  }
];

export default function AdminTenantsPage() {
  const [tenants] = useState<TenantItem[]>(DEFAULT_TENANTS);
  const [tenantId, setTenantId] = useState('00000000-0000-0000-0000-000000005101');
  const [tenantUserId, setTenantUserId] = useState('00000000-0000-0000-0000-000000005201');
  const [rate, setRate] = useState('0.40');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleCreateF0 = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!tenantId || !tenantUserId) {
      toast.error('Vui lòng điền đủ Tenant ID và Tenant User ID!');
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await fetch('/api/wallet/tree/f0', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          tenant_id: tenantId,
          tenant_user_id: tenantUserId,
          rate: parseFloat(rate) || 0.4
        })
      });

      if (!res.ok) {
        const json = await res.json().catch(() => null);
        throw new Error(json?.message || 'Không thể tạo Master IB F0');
      }

      toast.success('Đã khởi tạo và chỉ định Master IB F0 thành công!');
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Lỗi khi tạo F0';
      toast.error(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className='max-w-6xl mx-auto space-y-6 animate-in fade-in duration-300'>
      {/* Header */}
      <div className='flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-border/30'>
        <div>
          <h1 className='text-2xl font-black uppercase tracking-tight text-foreground'>
            Quản Trị Tenant & Sàn Giao Dịch
          </h1>
          <p className='text-xs text-muted-foreground mt-0.5'>
            Cấu hình đối tác sàn, quản lý phân vùng dữ liệu và chỉ định Master IB (F0) đầu nhánh.
          </p>
        </div>
      </div>

      <div className='grid grid-cols-1 lg:grid-cols-12 gap-6'>
        {/* Left Column: Tenant List (7 cols) */}
        <div className='lg:col-span-7 space-y-4'>
          <Card className='bg-card/40 border border-border/50 rounded-2xl shadow-xl overflow-hidden'>
            <CardHeader className='pb-3 border-b border-border/20'>
              <div className='flex items-center gap-2.5'>
                <Icons.layoutGrid className='size-5 text-primary' />
                <CardTitle className='text-base font-black text-foreground'>
                  Danh Sách Sàn & Tenant Hoạt Động
                </CardTitle>
              </div>
              <CardDescription className='text-xs text-muted-foreground'>
                Các sàn đối tác đã kích hoạt liên kết Webhook và SSO trong Go backend.
              </CardDescription>
            </CardHeader>

            <CardContent className='p-0 divide-y divide-border/15'>
              {tenants.map((t) => (
                <div
                  key={t.id}
                  className='p-4 sm:p-5 flex items-center justify-between gap-4 hover:bg-muted/10 transition-colors'
                >
                  <div className='space-y-1 min-w-0'>
                    <div className='flex items-center gap-2'>
                      <span className='font-black text-sm text-foreground truncate'>{t.name}</span>
                      <span className='px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'>
                        {t.status}
                      </span>
                    </div>
                    <div className='text-xs font-mono text-muted-foreground truncate'>
                      ID: {t.id}
                    </div>
                  </div>

                  <div className='text-right shrink-0 space-y-0.5'>
                    <div className='text-xs font-bold text-foreground'>
                      Cap Hoa Hồng: <span className='text-primary font-mono'>{t.defaultRate}</span>
                    </div>
                    <div className='text-[11px] text-muted-foreground'>{t.f0Status}</div>
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>
        </div>

        {/* Right Column: Create / Assign Master IB F0 Form (5 cols) */}
        <div className='lg:col-span-5'>
          <Card className='bg-card/40 border border-primary/20 shadow-xl rounded-2xl overflow-hidden'>
            <CardHeader className='pb-4 border-b border-border/20'>
              <div className='flex items-center gap-2.5'>
                <Icons.userCheck className='size-5 text-primary' />
                <CardTitle className='text-base font-black text-foreground'>
                  Chỉ Định Master IB (F0)
                </CardTitle>
              </div>
              <CardDescription className='text-xs text-muted-foreground'>
                Khởi tạo gốc cây hoa hồng cho đối tác sàn mới (`POST /api/wallet/tree/f0`).
              </CardDescription>
            </CardHeader>

            <CardContent className='p-6 space-y-4'>
              <form onSubmit={handleCreateF0} className='space-y-3.5'>
                <div className='space-y-1'>
                  <label
                    htmlFor='tenant-id-input'
                    className='text-xs font-bold text-muted-foreground uppercase tracking-wider'
                  >
                    Tenant ID (UUID)
                  </label>
                  <input
                    id='tenant-id-input'
                    type='text'
                    required
                    value={tenantId}
                    onChange={(e) => setTenantId(e.target.value)}
                    className='w-full bg-muted/20 border border-border/50 rounded-xl px-3 py-2 text-xs font-mono text-foreground focus:outline-none focus:ring-1 focus:ring-primary'
                  />
                </div>

                <div className='space-y-1'>
                  <label
                    htmlFor='tenant-user-id-input'
                    className='text-xs font-bold text-muted-foreground uppercase tracking-wider'
                  >
                    Tenant User ID (UUID Đại Lý)
                  </label>
                  <input
                    id='tenant-user-id-input'
                    type='text'
                    required
                    value={tenantUserId}
                    onChange={(e) => setTenantUserId(e.target.value)}
                    className='w-full bg-muted/20 border border-border/50 rounded-xl px-3 py-2 text-xs font-mono text-foreground focus:outline-none focus:ring-1 focus:ring-primary'
                  />
                </div>

                <div className='space-y-1'>
                  <label
                    htmlFor='tenant-rate-input'
                    className='text-xs font-bold text-muted-foreground uppercase tracking-wider'
                  >
                    Tỷ Lệ Chiết Khấu Ban Đầu (0.00 - 1.00)
                  </label>
                  <input
                    id='tenant-rate-input'
                    type='number'
                    step='0.01'
                    min='0'
                    max='1'
                    required
                    value={rate}
                    onChange={(e) => setRate(e.target.value)}
                    className='w-full bg-muted/20 border border-border/50 rounded-xl px-3 py-2 text-xs font-mono text-foreground focus:outline-none focus:ring-1 focus:ring-primary'
                  />
                </div>

                <div className='pt-2'>
                  <Button
                    type='submit'
                    disabled={isSubmitting}
                    className='w-full h-10 rounded-xl font-black text-xs bg-primary hover:bg-primary/90 text-primary-foreground gap-1.5 shadow-md shadow-primary/20'
                  >
                    {isSubmitting ? (
                      <Icons.spinner className='size-3.5 animate-spin' />
                    ) : (
                      <Icons.shieldCheck className='size-3.5' />
                    )}
                    <span>Kích Hoạt Master IB Đầu Nhánh</span>
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
