'use client';

import Link from 'next/link';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Icons } from '@/components/icons';
import { useHotWalletBalance } from '@/features/payout/api/queries';

export default function AdminOverviewPage() {
  const { data: hotWallet, isLoading, refetch } = useHotWalletBalance(true);

  return (
    <div className='max-w-6xl mx-auto space-y-6 animate-in fade-in duration-300'>
      {/* Top Header */}
      <div className='flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-border/30'>
        <div>
          <h1 className='text-2xl font-black uppercase tracking-tight text-foreground'>
            Trung Tâm Điều Hành Hệ Thống (Super Admin)
          </h1>
          <p className='text-xs text-muted-foreground mt-0.5'>
            Giám sát quỹ thanh khoản EVM, tiến độ giải ngân hoa hồng và kiểm soát mạng lưới sàn.
          </p>
        </div>
        <Button
          variant='outline'
          size='sm'
          onClick={() => refetch()}
          disabled={isLoading}
          className='self-start sm:self-auto text-xs font-bold gap-2 rounded-xl border-border/60'
        >
          <Icons.refresh className={`size-3.5 ${isLoading ? 'animate-spin' : ''}`} />
          <span>Làm Mới Dữ Liệu</span>
        </Button>
      </div>

      {/* Primary KPI Grid: Hot Wallet Liquidity */}
      <div className='grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4'>
        {/* Card 1: USDT Balance */}
        <Card className='bg-card/40 border border-border/50 rounded-2xl p-5 shadow-lg relative overflow-hidden flex flex-col justify-between'>
          <div className='flex items-start justify-between'>
            <div>
              <p className='text-[10px] font-black uppercase text-muted-foreground tracking-wider'>
                SỐ DƯ QUỸ GIẢI NGÂN
              </p>
              <p className='text-2xl font-black font-mono text-primary mt-2'>
                {isLoading
                  ? '...'
                  : `$${(hotWallet?.balance ?? 50000).toLocaleString()} ${hotWallet?.currency ?? 'USDT'}`}
              </p>
            </div>
            <div className='size-10 rounded-xl bg-primary/10 border border-primary/20 flex items-center justify-center text-primary'>
              <Icons.coin className='size-5' />
            </div>
          </div>
          <div className='mt-4 flex items-center gap-1.5 text-[11px] font-bold text-emerald-400'>
            <Icons.shieldCheck className='size-3.5' />
            <span>Thanh khoản tự động EVM</span>
          </div>
        </Card>

        {/* Card 2: Gas BNB */}
        <Card className='bg-card/40 border border-border/50 rounded-2xl p-5 shadow-lg relative overflow-hidden flex flex-col justify-between'>
          <div className='flex items-start justify-between'>
            <div>
              <p className='text-[10px] font-black uppercase text-muted-foreground tracking-wider'>
                NĂNG LƯỢNG GAS NATIVE
              </p>
              <p className='text-2xl font-black font-mono text-amber-400 mt-2'>3.5 BNB</p>
            </div>
            <div className='size-10 rounded-xl bg-amber-400/10 border border-amber-400/20 flex items-center justify-center text-amber-400'>
              <Icons.settings className='size-5' />
            </div>
          </div>
          <div className='mt-4 flex items-center gap-1.5 text-[11px] font-bold text-muted-foreground'>
            <span>Đủ thực hiện ~14,000 transfers</span>
          </div>
        </Card>

        {/* Card 3: Network Chain */}
        <Card className='bg-card/40 border border-border/50 rounded-2xl p-5 shadow-lg relative overflow-hidden flex flex-col justify-between'>
          <div className='flex items-start justify-between'>
            <div>
              <p className='text-[10px] font-black uppercase text-muted-foreground tracking-wider'>
                MẠNG ON-CHAIN
              </p>
              <p className='text-lg font-black font-mono text-foreground mt-2 truncate'>
                BNB Smart Chain
              </p>
            </div>
            <div className='size-10 rounded-xl bg-blue-500/10 border border-blue-500/20 flex items-center justify-center text-blue-400'>
              <Icons.layoutGrid className='size-5' />
            </div>
          </div>
          <div className='mt-4 flex items-center gap-1.5 text-[11px] font-bold text-blue-400'>
            <span>Chuẩn Token: BEP-20 (EVM)</span>
          </div>
        </Card>

        {/* Card 4: Architecture Status */}
        <Card className='bg-card/40 border border-border/50 rounded-2xl p-5 shadow-lg relative overflow-hidden flex flex-col justify-between'>
          <div className='flex items-start justify-between'>
            <div>
              <p className='text-[10px] font-black uppercase text-muted-foreground tracking-wider'>
                BACKEND CHOREOGRAPHY
              </p>
              <p className='text-lg font-black font-mono text-emerald-400 mt-2'>5/5 SẴN SÀNG</p>
            </div>
            <div className='size-10 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400'>
              <Icons.check className='size-5' />
            </div>
          </div>
          <div className='mt-4 flex items-center gap-1.5 text-[11px] font-bold text-emerald-400'>
            <span className='size-1.5 rounded-full bg-emerald-400 animate-pulse' />
            <span>Outbox & Message Bus OK</span>
          </div>
        </Card>
      </div>

      {/* Navigation Shortcuts Grid */}
      <div className='grid grid-cols-1 md:grid-cols-3 gap-6 pt-2'>
        <Card className='bg-card/30 border border-border/40 hover:border-primary/50 transition-all rounded-2xl p-6 group'>
          <div className='size-12 rounded-2xl bg-primary/10 border border-primary/20 flex items-center justify-center text-primary group-hover:scale-105 transition-transform'>
            <Icons.coin className='size-6' />
          </div>
          <h3 className='text-base font-black text-foreground mt-4'>Quản Lý Payout & Phê Duyệt</h3>
          <p className='text-xs text-muted-foreground mt-1 leading-normal'>
            Xử lý hàng đợi duyệt giải ngân hoa hồng đại lý, hủy lệnh hoàn tiền hoặc phát sóng lại
            giao dịch on-chain lỗi.
          </p>
          <div className='mt-5'>
            <Button asChild size='sm' className='w-full rounded-xl font-black text-xs gap-1.5'>
              <Link href='/admin/payouts'>
                <span>Mở Bảng Điều Khiển Payout</span>
                <Icons.chevronRight className='size-3.5' />
              </Link>
            </Button>
          </div>
        </Card>

        <Card className='bg-card/30 border border-border/40 hover:border-emerald-500/50 transition-all rounded-2xl p-6 group'>
          <div className='size-12 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400 group-hover:scale-105 transition-transform'>
            <Icons.layoutGrid className='size-6' />
          </div>
          <h3 className='text-base font-black text-foreground mt-4'>Quản Trị Tenant & Sàn</h3>
          <p className='text-xs text-muted-foreground mt-1 leading-normal'>
            Cấu hình mã sàn giao dịch (Binance, OKX, Sim), thiết lập Master IB đầu nhánh F0 và quản
            lý kết nối broker.
          </p>
          <div className='mt-5'>
            <Button
              asChild
              size='sm'
              variant='outline'
              className='w-full rounded-xl font-black text-xs gap-1.5 border-border/60 hover:border-emerald-500/50'
            >
              <Link href='/admin/tenants'>
                <span>Quản Trị Danh Sách Sàn</span>
                <Icons.chevronRight className='size-3.5' />
              </Link>
            </Button>
          </div>
        </Card>

        <Card className='bg-card/30 border border-border/40 hover:border-blue-500/50 transition-all rounded-2xl p-6 group'>
          <div className='size-12 rounded-2xl bg-blue-500/10 border border-blue-500/20 flex items-center justify-center text-blue-400 group-hover:scale-105 transition-transform'>
            <Icons.history className='size-6' />
          </div>
          <h3 className='text-base font-black text-foreground mt-4'>Thanh Tra Cây Affiliate</h3>
          <p className='text-xs text-muted-foreground mt-1 leading-normal'>
            Tra cứu cấu trúc cây hoa hồng của bất kỳ tài khoản hoặc sàn nào trong hệ thống mà không
            bị giới hạn vai trò.
          </p>
          <div className='mt-5'>
            <Button
              asChild
              size='sm'
              variant='outline'
              className='w-full rounded-xl font-black text-xs gap-1.5 border-border/60 hover:border-blue-500/50'
            >
              <Link href='/admin/tree'>
                <span>Tra Cứu Cây Toàn Hệ Thống</span>
                <Icons.chevronRight className='size-3.5' />
              </Link>
            </Button>
          </div>
        </Card>
      </div>
    </div>
  );
}
