'use client';

import * as React from 'react';
import { useTranslations } from 'next-intl';
import { toast } from 'sonner';
import { Icons } from '@/components/icons';
import { Button } from '@/components/ui/button';

interface EmailSecuritySectionProps {
  emailAddress?: string;
}

export function EmailSecuritySection({
  emailAddress = 'user1234@gmail.com'
}: EmailSecuritySectionProps) {
  const t = useTranslations('settings.emailSecurity');
  const tCommon = useTranslations('common');

  const [isEmailVerified, setIsEmailVerified] = React.useState(false);
  const [isSendingOTP, setIsSendingOTP] = React.useState(false);
  const [showOTPEntry, setShowOTPEntry] = React.useState(false);
  const [otpCode, setOtpCode] = React.useState('');
  const [isConfirmingOTP, setIsConfirmingOTP] = React.useState(false);

  const handleSendOTP = () => {
    setIsSendingOTP(true);
    setTimeout(() => {
      setIsSendingOTP(false);
      setShowOTPEntry(true);
      toast.success(t('otpSentToast'));
    }, 1000);
  };

  const handleConfirmOTP = () => {
    if (otpCode.length < 4) {
      toast.error(t('otpInvalidToast'));
      return;
    }

    setIsConfirmingOTP(true);
    setTimeout(() => {
      setIsConfirmingOTP(false);
      setIsEmailVerified(true);
      setShowOTPEntry(false);
      toast.success(t('otpSuccessToast'));
    }, 1000);
  };

  return (
    <div className='space-y-2.5 pb-5 border-b border-border/10'>
      <div className='flex items-center justify-between'>
        <div className='flex items-center gap-2 text-blue-400'>
          <Icons.mail className='size-4.5' />
          <span className='text-xs font-black uppercase tracking-wider'>{t('title')}</span>
        </div>
        <div>
          {isEmailVerified ? (
            <span className='px-2.5 py-1 rounded bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-xs font-bold uppercase tracking-wider flex items-center gap-1 shadow-sm leading-none'>
              <Icons.shieldCheck className='size-3 shrink-0' />
              {t('verified')}
            </span>
          ) : (
            <span className='px-2.5 py-1 rounded bg-amber-500/10 border border-amber-500/20 text-amber-400 text-xs font-bold uppercase tracking-wider shadow-sm leading-none'>
              {t('unverified')}
            </span>
          )}
        </div>
      </div>

      <div className='flex items-stretch gap-2.5'>
        <input
          type='email'
          value={emailAddress}
          disabled
          className='flex-1 bg-muted/10 border border-border/30 rounded-xl px-3.5 py-2.5 text-sm font-bold text-muted-foreground/80 cursor-not-allowed leading-none'
        />
        {!isEmailVerified && !showOTPEntry && (
          <Button
            onClick={handleSendOTP}
            disabled={isSendingOTP}
            className='h-11 px-4.5 rounded-xl bg-slate-800 hover:bg-slate-700 active:bg-slate-900 border border-border/40 text-foreground font-black text-sm gap-1.5 shrink-0 transition-all leading-none'
          >
            {isSendingOTP ? (
              <Icons.spinner className='size-4 animate-spin' />
            ) : (
              <Icons.send className='size-3.5 text-primary' />
            )}
            <span>{t('verify')}</span>
          </Button>
        )}
      </div>

      {showOTPEntry && (
        <div className='space-y-2.5 p-3.5 rounded-xl bg-muted/20 border border-border/40 animate-in slide-in-from-top-3 duration-200 mt-2.5'>
          <label
            htmlFor='otp-code-input'
            className='text-[10px] font-black text-muted-foreground uppercase tracking-widest block'
          >
            {t('otpLabel')}
          </label>
          <div className='flex gap-2.5'>
            <input
              id='otp-code-input'
              type='text'
              value={otpCode}
              onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
              className='flex-1 bg-muted/30 border border-border/60 rounded-lg px-2.5 py-2 text-center text-sm font-black font-mono tracking-widest text-foreground focus:outline-none focus:ring-1 focus:ring-primary/40 focus:border-primary/40 transition-all'
              placeholder='------'
              maxLength={6}
            />
            <Button
              onClick={handleConfirmOTP}
              disabled={isConfirmingOTP}
              className='px-4.5 rounded-lg bg-primary hover:bg-primary/95 text-primary-foreground font-black text-sm gap-1.5'
            >
              {isConfirmingOTP ? (
                <Icons.spinner className='size-3.5 animate-spin' />
              ) : (
                <Icons.check className='size-3.5' />
              )}
              {tCommon('confirm')}
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
