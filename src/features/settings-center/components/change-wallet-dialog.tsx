'use client';

import * as React from 'react';
import { useTranslations } from 'next-intl';
import { toast } from 'sonner';
import { Icons } from '@/components/icons';
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle
} from '@/components/ui/dialog';
import {
  useRegisterPayoutWallet,
  useVerifyPayoutWalletOtp
} from '@/features/wallet-center/queries';
import { formatTradeDateTime } from '@/features/trades/format';
import { isCoolingDown } from '@/features/wallet-center/mappers';
import { useAppUser } from '@/lib/auth';
import { truncateHex } from '@/lib/format-address';
import { PayoutWalletErrorCode, toPayoutWalletErrorCode } from '../payout-wallet-errors';
import { ChangeWalletAddressStep } from './change-wallet-address-step';
import { ChangeWalletOtpStep } from './change-wallet-otp-step';
import { TOUCH_TARGET } from '@/lib/touch-target';
import { cn } from '@/lib/utils';

export interface ChangeWalletDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  currentAddress: string | null;
  maskedEmail: string;
}

enum DialogStep {
  ADDRESS = 'address',
  OTP = 'otp'
}

export function ChangeWalletDialog({
  open,
  onOpenChange,
  currentAddress,
  maskedEmail
}: ChangeWalletDialogProps) {
  const t = useTranslations('settingsCenter.walletDialog');
  const { user } = useAppUser();
  const registerWallet = useRegisterPayoutWallet();
  const verifyOtp = useVerifyPayoutWalletOtp();
  const [step, setStep] = React.useState<DialogStep>(DialogStep.ADDRESS);
  const [address, setAddress] = React.useState('');
  const [walletId, setWalletId] = React.useState<string | null>(null);

  const isOtp = step === DialogStep.OTP;
  // Caller's own ids; wallet-svc rejects ids that don't belong to the JWT subject
  const tenantId = user?.tenantId;
  const tenantUserId = user?.tenantUserId;

  function handleOpenChange(next: boolean): void {
    if (!next) {
      setStep(DialogStep.ADDRESS);
      setWalletId(null);
    }
    onOpenChange(next);
  }

  async function requestCode(nextAddress: string): Promise<PayoutWalletErrorCode | null> {
    if (!tenantId || !tenantUserId) return PayoutWalletErrorCode.NO_SESSION;
    try {
      const wallet = await registerWallet.mutateAsync({
        tenantId,
        tenantUserId,
        walletAddress: nextAddress
      });
      setAddress(nextAddress);
      setWalletId(wallet.id);
      return null;
    } catch (error) {
      return toPayoutWalletErrorCode(error);
    }
  }

  async function handleSendCode(nextAddress: string): Promise<PayoutWalletErrorCode | null> {
    const error = await requestCode(nextAddress);
    if (!error) setStep(DialogStep.OTP);
    return error;
  }

  async function handleVerify(otpCode: string): Promise<PayoutWalletErrorCode | null> {
    if (!tenantId || !tenantUserId || !walletId) return PayoutWalletErrorCode.NO_SESSION;
    try {
      const wallet = await verifyOtp.mutateAsync({
        tenantId,
        tenantUserId,
        userWalletId: walletId,
        otpCode
      });
      const shortAddress = truncateHex(wallet.address);
      toast.success(t('otp.success'), {
        description:
          wallet.usableAt && isCoolingDown(wallet)
            ? t('otp.successCoolingDown', {
                address: shortAddress,
                time: formatTradeDateTime(wallet.usableAt)
              })
            : t('otp.successDescription', { address: shortAddress })
      });
      return null;
    } catch (error) {
      return toPayoutWalletErrorCode(error);
    }
  }
  const title = isOtp ? t('otp.title') : currentAddress ? t('changeTitle') : t('addTitle');
  const description = isOtp
    ? t('otp.description', { email: maskedEmail })
    : t('description', { email: maskedEmail });

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className='bg-z-surface border-z-line2 shadow-z-pop gap-0 rounded-2xl p-0 max-sm:pb-[env(safe-area-inset-bottom)] sm:max-w-[420px] [&>button:last-child]:hidden'>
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
            className={cn(
              TOUCH_TARGET,
              'text-z-muted hover:bg-z-hover hover:text-z-fg focus-visible:outline-z-primary inline-flex size-8 shrink-0 cursor-pointer items-center justify-center rounded-[10px] focus-visible:outline-2'
            )}
          >
            <Icons.close size={18} />
          </DialogClose>
        </div>

        {isOtp ? (
          <ChangeWalletOtpStep
            address={address}
            maskedEmail={maskedEmail}
            onEditAddress={() => setStep(DialogStep.ADDRESS)}
            onVerify={handleVerify}
            onResend={() => requestCode(address)}
            onClose={() => handleOpenChange(false)}
          />
        ) : (
          <ChangeWalletAddressStep
            currentAddress={currentAddress}
            onSendCode={handleSendCode}
            onCancel={() => handleOpenChange(false)}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}
