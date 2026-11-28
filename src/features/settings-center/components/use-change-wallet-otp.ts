'use client';

import * as React from 'react';
import { useTranslations } from 'next-intl';
import { toast } from 'sonner';

import { useAppForm } from '@/components/ui/tanstack-form';
import { MOCK_OTP, OTP_LENGTH, OTP_MAX_ATTEMPTS } from '../constants';
import { truncateHex } from '../format';
import { focusOtpDigit } from './otp-digit-inputs';
import { useOtpSession } from './use-otp-session';

const EMPTY_DIGITS: string[] = Array.from({ length: OTP_LENGTH }, () => '');

interface UseChangeWalletOtpParams {
  address: string;
  maskedEmail: string;
  onVerified: (address: string) => void;
  onClose: () => void;
}

/** OTP step state: session timers, TanStack form, resend and the inline status message. */
export function useChangeWalletOtp({
  address,
  maskedEmail,
  onVerified,
  onClose
}: UseChangeWalletOtpParams) {
  const t = useTranslations('settingsCenter.walletDialog');
  const digitRefs = React.useRef<(HTMLInputElement | null)[]>([]);
  const session = useOtpSession();
  const { attempts, wrong, locked, expired, blocked } = session;

  const form = useAppForm({
    defaultValues: { digits: EMPTY_DIGITS },
    onSubmit: ({ value }) => {
      const code = value.digits.join('');
      if (code.length < OTP_LENGTH || blocked) return;
      if (code === MOCK_OTP) {
        onVerified(address);
        onClose();
        toast.success(t('otp.success'), {
          description: t('otp.successDescription', { address: truncateHex(address) })
        });
        return;
      }
      session.recordFailure();
      if (attempts + 1 < OTP_MAX_ATTEMPTS) focusOtpDigit(digitRefs, 0);
    }
  });

  React.useEffect(() => {
    focusOtpDigit(digitRefs, 0);
  }, [session.sentAt]);

  function handleResend(): void {
    session.restart();
    form.reset();
    toast(t('otp.resent', { email: maskedEmail }));
  }

  let otpMessage: string | null = null;
  if (locked) otpMessage = t('otp.locked', { max: OTP_MAX_ATTEMPTS });
  else if (expired) otpMessage = t('otp.expired');
  else if (wrong) otpMessage = t('otp.wrong', { count: OTP_MAX_ATTEMPTS - attempts });

  return { form, digitRefs, session, handleResend, otpMessage };
}
