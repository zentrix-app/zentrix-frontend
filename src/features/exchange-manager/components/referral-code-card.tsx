'use client';

import React from 'react';
import { useTranslations } from 'next-intl';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Icons } from '@/components/icons';
import { toast } from 'sonner';

interface ReferralCodeCardProps {
  tier: 'F0' | 'F1' | 'F2';
  referralCode: string | null;
}

export function ReferralCodeCard({ tier, referralCode }: ReferralCodeCardProps) {
  const t = useTranslations('exchange.referralCard');

  if (!referralCode) {
    return null;
  }

  const tierLabel =
    tier === 'F0' ? t('tierLabelF0') : tier === 'F1' ? t('tierLabelF1') : t('tierLabelF2');

  const handleCopy = () => {
    navigator.clipboard.writeText(referralCode);
    toast.success(t('copySuccess'));
  };

  return (
    <Card className='bg-card/40 border-primary/20 shadow-xl backdrop-blur-md rounded-2xl relative overflow-hidden'>
      {/* Glow effect */}
      <div className='absolute top-0 right-0 w-32 h-32 bg-primary/10 rounded-full blur-2xl -translate-y-1/2 translate-x-1/2' />

      <CardHeader className='pb-3'>
        <div className='flex items-center gap-2'>
          <div className='size-8 rounded-lg bg-primary/10 flex items-center justify-center'>
            <Icons.share className='size-4 text-primary' />
          </div>
          <div>
            <CardTitle className='text-sm font-bold text-foreground'>{t('title')}</CardTitle>
            <CardDescription className='text-[10px] text-muted-foreground'>
              {t('description', { target: tier === 'F0' ? 'F1' : 'F2' })}
            </CardDescription>
          </div>
        </div>
      </CardHeader>

      <CardContent className='pt-0'>
        <div className='flex items-center gap-3 p-3 rounded-xl bg-muted/30 border border-border/50'>
          <div className='flex-1 min-w-0'>
            <span className='text-lg font-black font-mono tracking-wider text-primary uppercase'>
              {referralCode}
            </span>
            <p className='text-[10px] text-muted-foreground mt-0.5'>
              {t('tierLevel', { tier: tierLabel })}
            </p>
          </div>
          <Button
            variant='outline'
            size='sm'
            onClick={handleCopy}
            className='h-9 px-3 rounded-lg bg-primary/5 border-primary/20 hover:bg-primary/10 text-primary font-bold text-xs gap-1.5 shrink-0'
          >
            <Icons.copy className='size-3.5' />
            {t('copyBtn')}
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
