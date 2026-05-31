import PageContainer from '@/components/layout/page-container';
import { Card } from '@/components/ui/card';
import { Icons } from '@/components/icons';
import React from 'react';

export default function OverViewLayout({
  sales,
  pie_stats,
  bar_stats,
  area_stats
}: {
  sales: React.ReactNode;
  pie_stats: React.ReactNode;
  bar_stats: React.ReactNode;
  area_stats: React.ReactNode;
}) {
  return (
    <PageContainer>
      <div className='flex flex-1 flex-col space-y-6'>
        <div className='flex items-center justify-between'>
          <div className='space-y-1'>
            <h2 className='text-2xl font-bold tracking-tight'>Thống Kê</h2>
          </div>
          <div className='flex items-center gap-2 text-sm text-muted-foreground'>
            <span>Cập nhật lúc: {new Date().toLocaleTimeString()}</span>
          </div>
        </div>

        <div className='grid grid-cols-1 gap-6 lg:grid-cols-7'>
          <div className='col-span-1 flex flex-col gap-6 lg:col-span-5'>
            <div className='grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4'>
              {/* Card 1 */}
              <Card className='bg-card/30 border border-border/40 p-5 rounded-2xl shadow-sm hover:border-border/80 transition-all duration-200 select-none flex flex-col justify-between min-h-[140px]'>
                <div className='flex justify-between items-start w-full'>
                  <div>
                    <p className='text-[10px] md:text-[11px] font-extrabold tracking-wider text-muted-foreground uppercase'>
                      TỔNG VOLUME GIAO DỊCH
                    </p>
                    <p className='text-2xl font-bold font-mono text-foreground mt-2'>$3,030,400</p>
                  </div>
                  <div className='flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-500 border border-emerald-500/20'>
                    <Icons.trendingUp className='h-5 w-5' />
                  </div>
                </div>
                <div className='mt-4 flex items-center gap-1 text-[11px] font-bold text-emerald-500'>
                  <span>↗ +18.4% so với tháng trước</span>
                </div>
              </Card>

              {/* Card 2 */}
              <Card className='bg-card/30 border border-border/40 p-5 rounded-2xl shadow-sm hover:border-border/80 transition-all duration-200 select-none flex flex-col justify-between min-h-[140px]'>
                <div className='flex justify-between items-start w-full'>
                  <div>
                    <p className='text-[10px] md:text-[11px] font-extrabold tracking-wider text-muted-foreground uppercase'>
                      LỢI NHUẬN SÀN THỰC TẾ
                    </p>
                    <p className='text-2xl font-bold font-mono text-foreground mt-2'>$141,316</p>
                  </div>
                  <div className='flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-500 border border-emerald-500/20'>
                    <Icons.badgeCheck className='h-5 w-5' />
                  </div>
                </div>
                <div className='mt-4 flex items-center gap-1 text-[11px] font-bold text-emerald-500'>
                  <span>↗ +12.1% so với tháng trước</span>
                </div>
              </Card>

              {/* Card 3 */}
              <Card className='bg-card/30 border border-border/40 p-5 rounded-2xl shadow-sm hover:border-border/80 transition-all duration-200 select-none flex flex-col justify-between min-h-[140px]'>
                <div className='flex justify-between items-start w-full'>
                  <div>
                    <p className='text-[10px] md:text-[11px] font-extrabold tracking-wider text-muted-foreground uppercase'>
                      HOA HỒNG F0 TÍCH LŨY
                    </p>
                    <p className='text-2xl font-bold font-mono text-foreground mt-2'>$81,342</p>
                  </div>
                  <div className='flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-500 border border-emerald-500/20'>
                    <Icons.wallet className='h-5 w-5' />
                  </div>
                </div>
                <div className='mt-4 flex items-center gap-1.5 text-[11px] font-bold text-emerald-500'>
                  <svg
                    xmlns='http://www.w3.org/2000/svg'
                    width='14'
                    height='14'
                    viewBox='0 0 24 24'
                    fill='none'
                    stroke='currentColor'
                    strokeWidth='2.5'
                    strokeLinecap='round'
                    strokeLinejoin='round'
                    className='h-3.5 w-3.5 text-emerald-500'
                  >
                    <path d='M12 4L3 8L12 12L21 8L12 4Z' />
                    <path d='M3 12L12 16L21 12' />
                    <path d='M3 16L12 20L21 16' />
                  </svg>
                  <span>Thu nhập ròng giữ lại</span>
                </div>
              </Card>

              {/* Card 4 */}
              <Card className='bg-card/30 border border-border/40 p-5 rounded-2xl shadow-sm hover:border-border/80 transition-all duration-200 select-none flex flex-col justify-between min-h-[140px]'>
                <div className='flex justify-between items-start w-full'>
                  <div>
                    <p className='text-[10px] md:text-[11px] font-extrabold tracking-wider text-muted-foreground uppercase'>
                      ĐẠI LÝ VÀ TRADER (F1/F2)
                    </p>
                    <p className='text-2xl font-bold font-mono text-foreground mt-2 flex items-baseline gap-1'>
                      50
                      <span className='text-[13px] font-bold text-muted-foreground lowercase'>
                        thành viên
                      </span>
                    </p>
                  </div>
                  <div className='flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-500 border border-emerald-500/20'>
                    <Icons.teams className='h-5 w-5' />
                  </div>
                </div>
                <div className='mt-4 flex items-center gap-1 text-[11px] font-bold text-muted-foreground'>
                  <span>
                    F1: <span className='text-emerald-500 font-extrabold'>11</span> • F2:{' '}
                    <span className='text-emerald-500 font-extrabold'>39</span>
                  </span>
                </div>
              </Card>
            </div>

            {bar_stats}
          </div>

          <div className='col-span-1 lg:col-span-2'>{pie_stats}</div>
        </div>

        {sales}
      </div>
    </PageContainer>
  );
}
