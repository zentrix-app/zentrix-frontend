'use client';

import React from 'react';
import { useTranslations } from 'next-intl';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Icons } from '@/components/icons';
import { toast } from 'sonner';
import { useCopyText } from '@/hooks/use-copy-text';
import { shareContent } from '@/lib/web-share';
import { Tier } from '../types';

const TIER_LABEL_KEY: Record<Tier, string> = {
  [Tier.F0]: 'tierLabelF0',
  [Tier.F1]: 'tierLabelF1',
  [Tier.F2]: 'tierLabelF2'
};

interface ReferralCodeCardProps {
  tier: Tier;
  referralCode: string | null;
}

export function ReferralCodeCard({ tier, referralCode }: ReferralCodeCardProps) {
  const t = useTranslations('exchange.referralCard');
  const tCommon = useTranslations('common');
  const copyText = useCopyText();

  if (!referralCode) {
    return null;
  }

  const tierLabel = t(TIER_LABEL_KEY[tier]);

  const handleShare = async () => {
    const inviteUrl =
      typeof window !== 'undefined'
        ? `${window.location.origin}/auth/sign-up?ref=${referralCode}`
        : '';

    const result = await shareContent({
      title: 'Zentrix Partner Invitation',
      text: `Mã giới thiệu đối tác: ${referralCode}`,
      url: inviteUrl
    });

    // The native share sheet gives its own feedback
    if (result.method === 'native') return;
    if (result.shared) toast.success(t('copySuccess'));
    else toast.error(tCommon('copyFailed'));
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
              {t('description', { target: tier === Tier.F0 ? Tier.F1 : Tier.F2 })}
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
          <div className='flex items-center gap-2 shrink-0'>
            <Button
              variant='outline'
              size='sm'
              onClick={handleShare}
              className='h-9 px-3 rounded-lg bg-primary/10 border-primary/30 hover:bg-primary/20 text-primary font-bold text-xs gap-1.5'
              title='Chia sẻ liên kết qua mạng xã hội'
            >
              <Icons.share className='size-3.5' />
              <span>{t('shareBtn')}</span>
            </Button>
            <Button
              variant='outline'
              size='sm'
              onClick={() => void copyText(referralCode, t('copySuccess'))}
              className='h-9 px-3 rounded-lg bg-muted/40 border-border/60 hover:bg-muted text-muted-foreground hover:text-foreground font-bold text-xs gap-1.5'
              title='Copy mã giới thiệu'
            >
              <Icons.copy className='size-3.5' />
              <span>{t('copyBtn')}</span>
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
