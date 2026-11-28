import { useTranslations } from 'next-intl';

import { DialogClose } from '@/components/ui/dialog';
import { ZButton, zText } from '@/components/zentrix/primitives';
import { cn } from '@/lib/utils';
import { MOCK_OTP, OTP_LENGTH, OTP_RESEND_AFTER_SECONDS } from '../constants';
import { formatCountdown } from '../format';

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
        className={cn(zText.link, 'mt-1.5 cursor-pointer text-[12px] font-semibold')}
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
  onResend: () => void;
}

export function OtpTimerRow({
  expired,
  remaining,
  elapsed,
  canResend,
  onResend
}: OtpTimerRowProps) {
  const t = useTranslations(T_NAMESPACE);
  return (
    <>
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
            zText.link,
            'cursor-pointer font-semibold disabled:text-z-muted disabled:cursor-not-allowed'
          )}
        >
          {canResend
            ? t('otp.resend')
            : t('otp.resendIn', { seconds: Math.ceil(OTP_RESEND_AFTER_SECONDS - elapsed) })}
        </button>
      </div>
      <div className='text-z-muted text-[11px]'>{t('otp.devHint', { code: MOCK_OTP })}</div>
    </>
  );
}

interface OtpStepFooterProps {
  codeLength: number;
  blocked: boolean;
  onClose: () => void;
}

export function OtpStepFooter({ codeLength, blocked, onClose }: OtpStepFooterProps) {
  const t = useTranslations(T_NAMESPACE);
  return (
    <div className='border-z-line flex justify-end gap-2 border-t px-5 py-4'>
      <DialogClose asChild>
        <ZButton onClick={onClose}>{t('cancel')}</ZButton>
      </DialogClose>
      <ZButton type='submit' variant='primary' disabled={codeLength < OTP_LENGTH || blocked}>
        {t('otp.verify')}
      </ZButton>
    </div>
  );
}
