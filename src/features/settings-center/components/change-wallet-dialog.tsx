'use client';

import * as React from 'react';
import { useTranslations } from 'next-intl';
import { Icons } from '@/components/icons';
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle
} from '@/components/ui/dialog';
import { ChangeWalletAddressStep } from './change-wallet-address-step';
import { ChangeWalletOtpStep } from './change-wallet-otp-step';

export interface ChangeWalletDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  currentAddress: string | null;
  maskedEmail: string;
  onVerified: (address: string) => void;
}

export function ChangeWalletDialog({
  open,
  onOpenChange,
  currentAddress,
  maskedEmail,
  onVerified
}: ChangeWalletDialogProps) {
  const t = useTranslations('settingsCenter.walletDialog');
  const [step, setStep] = React.useState<'address' | 'otp'>('address');
  const [address, setAddress] = React.useState('');

  const isOtp = step === 'otp';
  const title = isOtp ? t('otp.title') : currentAddress ? t('changeTitle') : t('addTitle');
  const description = isOtp
    ? t('otp.description', { email: maskedEmail })
    : t('description', { email: maskedEmail });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className='bg-z-surface border-z-line2 shadow-z-pop gap-0 rounded-2xl p-0 sm:max-w-[420px] [&>button:last-child]:hidden'>
        <div className='flex items-start gap-3 px-5 pt-5'>
          <div className='min-w-0 flex-1'>
            <DialogTitle className='m-0 text-[16px] leading-[1.4] font-semibold'>
              {title}
            </DialogTitle>
            <DialogDescription className='text-z-muted mt-0.5 text-[13px]'>
              {description}
            </DialogDescription>
          </div>
          <DialogClose
            aria-label={t('close')}
            className='text-z-muted hover:bg-z-hover hover:text-z-fg focus-visible:outline-z-primary inline-flex size-8 shrink-0 cursor-pointer items-center justify-center rounded-[10px] focus-visible:outline-2'
          >
            <Icons.close size={18} />
          </DialogClose>
        </div>

        {isOtp ? (
          <ChangeWalletOtpStep
            address={address}
            maskedEmail={maskedEmail}
            onEditAddress={() => setStep('address')}
            onVerified={onVerified}
            onClose={() => onOpenChange(false)}
          />
        ) : (
          <ChangeWalletAddressStep
            currentAddress={currentAddress}
            onSendCode={(nextAddress) => {
              setAddress(nextAddress);
              setStep('otp');
            }}
            onCancel={() => onOpenChange(false)}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}
