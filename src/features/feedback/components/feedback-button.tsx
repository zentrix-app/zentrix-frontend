'use client';

import * as React from 'react';
import dynamic from 'next/dynamic';
import { useTranslations } from 'next-intl';

import { Icons } from '@/components/icons';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger
} from '@/components/ui/dialog';
import { ZButton } from '@/components/zentrix/primitives';

const FeedbackForm = dynamic(() => import('./feedback-form').then((m) => m.FeedbackForm));

export function FeedbackButton() {
  const t = useTranslations('feedback');
  const [open, setOpen] = React.useState(false);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        {/* Sits above the mobile tab bar */}
        <ZButton
          variant='primary'
          aria-label={t('open')}
          className='shadow-z-pop fixed right-4 bottom-[calc(4.5rem+env(safe-area-inset-bottom))] z-30 max-[900px]:size-11 max-[900px]:px-0 min-[901px]:right-6 min-[901px]:bottom-6'
        >
          <Icons.chat size={18} />
          <span className='max-[900px]:hidden'>{t('open')}</span>
        </ZButton>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{t('title')}</DialogTitle>
          <DialogDescription>{t('description')}</DialogDescription>
        </DialogHeader>
        <FeedbackForm onSubmitted={() => setOpen(false)} />
      </DialogContent>
    </Dialog>
  );
}
