import { useTranslations } from 'next-intl';

import { DialogClose } from '@/components/ui/dialog';
import { ZButton, zText } from '@/components/zentrix/primitives';
import { cn } from '@/lib/utils';
import { OTP_LENGTH, OTP_RESEND_AFTER_SECONDS } from '../constants';
import { formatCountdown } from '../format';
import { TOUCH_TARGET } from '@/lib/touch-target';

const T_NAMESPACE = 'settingsCenter.walletDialog';

interface OtpAddressBlockProps {
  address: string;
  onEditAddress: () => void;
}

export function OtpAddressBlock({ address, onEditAddress }: OtpAddressBlockProps) {
  const t = useTranslations(T_NAMESPACE);
  return (
    <div>
      <div className='bg-z-sunken border-z-line rounded-xl border px-3.5 py-2.5 font-mono text-[13px] break-all'>
        {address}
      </div>
      <button
        type='button'
        onClick={onEditAddress}
        className={cn(TOUCH_TARGET, zText.link, 'mt-1.5 cursor-pointer text-[12px] font-semibold')}
      >
        {t('otp.editAddress')}
      </button>
    </div>
  );
}

interface OtpTimerRowProps {
  expired: boolean;
  remaining: number;
  elapsed: number;
  canResend: boolean;
  // A request is in flight: keep the plain resend label instead of a countdown
  busy: boolean;
  onResend: () => void;
}

export function OtpTimerRow({
  expired,
  remaining,
  elapsed,
  canResend,
  busy,
  onResend
}: OtpTimerRowProps) {
  const t = useTranslations(T_NAMESPACE);
  return (
    <div className='text-z-muted flex flex-wrap items-center justify-between gap-2 text-[12px]'>
      <span>
        {expired ? (
          t('otp.expiredShort')
        ) : (
          <>
            {t('otp.expiresIn')}{' '}
            <b className='num text-z-fg font-semibold'>{formatCountdown(remaining)}</b>
          </>
        )}
      </span>
      <button
        type='button'
        disabled={!canResend}
        onClick={onResend}
        className={cn(
          TOUCH_TARGET,
          zText.link,
          'cursor-pointer font-semibold disabled:text-z-muted disabled:cursor-not-allowed'
        )}
      >
        {canResend || busy
          ? t('otp.resend')
          : t('otp.resendIn', { seconds: Math.ceil(OTP_RESEND_AFTER_SECONDS - elapsed) })}
      </button>
    </div>
  );
}

interface OtpStepFooterProps {
  codeLength: number;
  blocked: boolean;
  verifying: boolean;
  onClose: () => void;
}

export function OtpStepFooter({ codeLength, blocked, verifying, onClose }: OtpStepFooterProps) {
  const t = useTranslations(T_NAMESPACE);
  return (
    <div className='border-z-line flex justify-end gap-2 border-t px-5 py-4'>
      <DialogClose asChild>
        <ZButton onClick={onClose}>{t('cancel')}</ZButton>
      </DialogClose>
      <ZButton type='submit' variant='primary' disabled={codeLength < OTP_LENGTH || blocked}>
        {verifying ? t('otp.verifying') : t('otp.verify')}
      </ZButton>
    </div>
  );
}
