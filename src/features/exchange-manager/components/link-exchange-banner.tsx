'use client';

import { Icons } from '@/components/icons';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import type { TenantConfig } from '@/types/tenant';

interface LinkExchangeBannerProps {
  tenant: TenantConfig;
  onOpenLinkModal: () => void;
}

export function LinkExchangeBanner({ tenant, onOpenLinkModal }: LinkExchangeBannerProps) {
  return (
    <Card className='border-primary/30 bg-primary/5 rounded-2xl shadow-xs'>
      <CardHeader className='pb-3'>
        <div className='flex items-center gap-3'>
          <div className='rounded-xl bg-primary/10 p-2.5 text-primary shrink-0'>
            <Icons.link className='size-5' />
          </div>
          <div>
            <CardTitle className='text-base sm:text-lg font-bold text-foreground'>
              Liên kết tài khoản sàn {tenant.exchange.name}
            </CardTitle>
            <CardDescription className='text-xs sm:text-sm text-muted-foreground mt-0.5'>
              Bạn chưa liên kết tài khoản {tenant.exchange.name}. Vui lòng liên kết để kích hoạt
              nhận hoa hồng hoàn phí và theo dõi giao dịch.
            </CardDescription>
          </div>
        </div>
      </CardHeader>
      <CardContent className='pt-0'>
        <Button onClick={onOpenLinkModal} size='sm' className='gap-2 rounded-xl font-bold'>
          <Icons.add className='size-4' />
          Liên kết ngay
        </Button>
      </CardContent>
    </Card>
  );
}
