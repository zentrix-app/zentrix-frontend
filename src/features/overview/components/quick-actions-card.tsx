'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Icons } from '@/components/icons';
import { toast } from 'sonner';
import { useTranslations } from 'next-intl';

export function QuickActionsCard() {
  const t = useTranslations('overview.quickAction');
  const [copied, setCopied] = useState(false);
  const referralCode = 'ZENTRIX-VIP-F0';

  const handleCopy = () => {
    navigator.clipboard.writeText(`https://app.zentrix.io/auth/sign-up?ref=${referralCode}`);
    setCopied(true);
    toast.success(t('copiedBtn'));
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <Card className='bg-gradient-to-br from-primary/15 via-card/60 to-card/30 border border-primary/30 rounded-2xl p-5 shadow-xl backdrop-blur-md relative overflow-hidden select-none'>
      <div className='absolute -right-10 -bottom-10 w-48 h-48 bg-primary/10 rounded-full blur-3xl' />

      <CardContent className='p-0 flex flex-col md:flex-row md:items-center justify-between gap-5 relative z-10'>
        {/* Left Info */}
        <div className='space-y-1.5 max-w-xl'>
          <div className='flex items-center gap-2'>
            <span className='px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-primary text-primary-foreground shadow-sm'>
              {t('tag')}
            </span>
            <span className='text-xs font-mono font-black text-primary bg-primary/10 px-2 py-0.5 rounded-md border border-primary/20'>
              {referralCode}
            </span>
          </div>
          <h3 className='text-base font-black text-foreground tracking-tight'>{t('title')}</h3>
          <p className='text-xs text-muted-foreground'>{t('description')}</p>
        </div>

        {/* Right Actions */}
        <div className='flex flex-wrap items-center gap-2.5 shrink-0'>
          <Button
            onClick={handleCopy}
            variant='outline'
            size='sm'
            className='h-10 px-4 rounded-xl text-xs font-bold gap-1.5 border-primary/40 bg-primary/5 hover:bg-primary/15 text-foreground transition-all'
          >
            {copied ? (
              <Icons.check className='size-4 text-emerald-400' />
            ) : (
              <Icons.copy className='size-4 text-primary' />
            )}
            <span>{copied ? t('copiedBtn') : t('copyBtn')}</span>
          </Button>

          <Link href='/dashboard/exchange-manager'>
            <Button
              variant='outline'
              size='sm'
              className='h-10 px-4 rounded-xl text-xs font-bold gap-1.5 border-border/60 hover:bg-muted/50 text-foreground'
            >
              <Icons.layoutGrid className='size-4 text-primary' />
              <span>{t('manageBrokersBtn')}</span>
            </Button>
          </Link>

          <Link href='/dashboard/withdrawal'>
            <Button
              size='sm'
              className='h-10 px-4 rounded-xl text-xs font-black gap-1.5 bg-primary text-primary-foreground hover:bg-primary/90 shadow-md shadow-primary/20'
            >
              <Icons.wallet className='size-4' />
              <span>{t('withdrawBtn')}</span>
            </Button>
          </Link>
        </div>
      </CardContent>
    </Card>
  );
}
