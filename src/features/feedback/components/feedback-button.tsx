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
import { cn } from '@/lib/utils';
import { EMPTY_FEEDBACK_DRAFT } from '../constants';
import type { FeedbackTarget } from '../types';

const FeedbackForm = dynamic(() => import('./feedback-form').then((m) => m.FeedbackForm));
const ElementPicker = dynamic(() => import('./element-picker').then((m) => m.ElementPicker));

enum FeedbackStep {
  CLOSED = 'closed',
  FORM = 'form',
  PICKING = 'picking'
}

export function FeedbackButton() {
  const t = useTranslations('feedback');
  const [step, setStep] = React.useState(FeedbackStep.CLOSED);
  const [target, setTarget] = React.useState<FeedbackTarget | null>(null);
  // Closing the dialog unmounts the form; in memory only, so the text never outlives the session
  const draftRef = React.useRef(EMPTY_FEEDBACK_DRAFT);

  const handleSubmitted = () => {
    draftRef.current = EMPTY_FEEDBACK_DRAFT;
    setTarget(null);
    setStep(FeedbackStep.CLOSED);
  };
  const openForm = React.useCallback(() => setStep(FeedbackStep.FORM), []);
  const handlePick = (picked: FeedbackTarget) => {
    setTarget(picked);
    openForm();
  };

  return (
    <>
      <Dialog
        open={step === FeedbackStep.FORM}
        onOpenChange={(open) => setStep(open ? FeedbackStep.FORM : FeedbackStep.CLOSED)}
      >
        <DialogTrigger asChild>
          {/* Sits above the mobile tab bar */}
          <ZButton
            variant='primary'
            aria-label={t('open')}
            className={cn(
              'shadow-z-pop fixed right-4 bottom-[calc(4.5rem+env(safe-area-inset-bottom))] z-30 max-[900px]:size-11 max-[900px]:px-0 min-[901px]:right-6 min-[901px]:bottom-6',
              step === FeedbackStep.PICKING && 'invisible'
            )}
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
          <FeedbackForm
            draftRef={draftRef}
            target={target}
            onPickElement={() => setStep(FeedbackStep.PICKING)}
            onClearElement={() => setTarget(null)}
            onSubmitted={handleSubmitted}
          />
        </DialogContent>
      </Dialog>
      {step === FeedbackStep.PICKING && <ElementPicker onPick={handlePick} onCancel={openForm} />}
    </>
  );
}
