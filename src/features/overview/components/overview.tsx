'use client';

import PageContainer from '@/components/layout/page-container';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
  CardAction
} from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { BarGraph } from './bar-graph';
import { PieGraph } from './pie-graph';
import { AreaGraph } from './area-graph';
import { RecentSales } from './recent-sales';
import { Icons } from '@/components/icons';
import { Badge } from '@/components/ui/badge';

export default function OverViewPage() {
  // Customized stats based on user role (Clerk User tier F0, F1, F2)
  const dashboardStats = [
    {
      title: 'Tổng volume tuyến dưới',
      value: '$1,245,600',
      trend: '+15.4%',
      trendType: 'up',
      subtext: 'Tăng trưởng so với tháng trước'
    },
    {
      title: 'Hoa hồng hệ thống',
      value: '$24,500',
      trend: '+12.5%',
      trendType: 'up',
      subtext: 'Đã hoàn về ví whitelisted'
    },
    {
      title: 'Đại lý hoạt động',
      value: '3 F1 / 12 F2',
      trend: '+2 đại lý',
      trendType: 'up',
      subtext: 'Mạng lưới phân cấp đa tầng'
    },
    {
      title: 'Lợi nhuận ròng F0',
      value: '$7,240',
      trend: '+8.3%',
      trendType: 'up',
      subtext: 'Hoa hồng sau khi chia sẻ giao kèo'
    }
  ];
  return (
    <PageContainer>
      <div className='flex flex-1 flex-col space-y-4 select-none'>
        <div className='flex flex-col sm:flex-row sm:items-center justify-between gap-4'>
          <div className='space-y-1.5'>
            <h2 className='text-2xl font-black tracking-tight text-foreground flex items-center gap-2'>
              Chào mừng quay trở lại 👋
            </h2>
            <p className='text-xs text-muted-foreground font-semibold'>
              Tài khoản cấp bậc của bạn:{' '}
              <span className='text-primary font-black uppercase tracking-wider'>F0</span>
            </p>
          </div>
          <div className='flex items-center space-x-2 shrink-0'>
            <Button className='font-bold rounded-xl h-10 shadow-lg shadow-primary/10'>
              <Icons.download className='size-4' />
              Xuất báo cáo
            </Button>
          </div>
        </div>

        <Tabs defaultValue='overview' className='space-y-4'>
          <TabsList className='bg-muted/30 border border-border/50 p-0.5 rounded-lg text-xs font-bold h-10'>
            <TabsTrigger value='overview' className='rounded-md px-4 py-1.5'>
              Tổng quan tài chính
            </TabsTrigger>
            <TabsTrigger value='analytics' disabled className='rounded-md px-4 py-1.5'>
              Báo cáo nâng cao
            </TabsTrigger>
          </TabsList>

          <TabsContent value='overview' className='space-y-6'>
            {/* Scoped Stats Cards */}
            <div className='grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4'>
              {dashboardStats.map((stat, i) => (
                <Card
                  key={i}
                  className='bg-card/40 border border-border/50 backdrop-blur-md shadow-md rounded-2xl relative overflow-hidden group hover:scale-[1.01] hover:border-border transition-all duration-300'
                >
                  <CardHeader className='pb-3'>
                    <CardDescription className='text-[10px] text-muted-foreground uppercase font-black tracking-wider'>
                      {stat.title}
                    </CardDescription>
                    <CardTitle className='text-2xl font-black font-mono text-foreground tracking-tight pt-1'>
                      {stat.value}
                    </CardTitle>
                    <CardAction>
                      <Badge
                        variant='outline'
                        className='bg-primary/5 text-primary border-primary/20 text-[9px] font-black uppercase tracking-widest rounded-md'
                      >
                        <Icons.trendingUp className='size-3 shrink-0' />
                        {stat.trend}
                      </Badge>
                    </CardAction>
                  </CardHeader>
                  <CardFooter className='text-[10px] text-muted-foreground font-semibold pb-4'>
                    {stat.subtext}
                  </CardFooter>
                </Card>
              ))}
            </div>

            {/* Graphs & Transaction details */}
            <div className='grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-7'>
              <div className='col-span-4'>
                <BarGraph />
              </div>
              <Card className='col-span-4 md:col-span-3 bg-card/40 border border-border/50 backdrop-blur-md rounded-2xl shadow-xl'>
                <RecentSales />
              </Card>
              <div className='col-span-4'>
                <AreaGraph />
              </div>
              <div className='col-span-4 md:col-span-3'>
                <PieGraph />
              </div>
            </div>
          </TabsContent>
        </Tabs>
      </div>
    </PageContainer>
  );
}
