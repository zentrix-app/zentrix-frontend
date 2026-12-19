'use client';

import * as React from 'react';
import { useTranslations } from 'next-intl';
import { toast } from 'sonner';

import { useAppForm } from '@/components/ui/tanstack-form';
import { truncateHex } from '@/lib/format-address';
import { OTP_LENGTH, OTP_MAX_ATTEMPTS } from '../constants';
import { CODE_DEAD_ERRORS, PayoutWalletErrorCode } from '../payout-wallet-errors';
import { focusOtpDigit } from './otp-digit-inputs';
import { useOtpSession } from './use-otp-session';

const EMPTY_DIGITS: string[] = Array.from({ length: OTP_LENGTH }, () => '');

export enum OtpAction {
  VERIFY = 'verify',
  RESEND = 'resend'
}

interface UseChangeWalletOtpParams {
  address: string;
  maskedEmail: string;
  // Each resolves to null on success or the mapped backend error
  onVerify: (code: string) => Promise<PayoutWalletErrorCode | null>;
  onResend: () => Promise<PayoutWalletErrorCode | null>;
  onClose: () => void;
}

/** OTP step state: session timers, TanStack form, backend verify/resend and the status message. */
export function useChangeWalletOtp({
  address,
  maskedEmail,
  onVerify,
  onResend,
  onClose
}: UseChangeWalletOtpParams) {
  const t = useTranslations('settingsCenter.walletDialog');
  const digitRefs = React.useRef<(HTMLInputElement | null)[]>([]);
  const session = useOtpSession();
  const [serverError, setServerError] = React.useState<PayoutWalletErrorCode | null>(null);
  const [pendingAction, setPendingAction] = React.useState<OtpAction | null>(null);
  const busy = pendingAction !== null;

  const form = useAppForm({
    defaultValues: { digits: EMPTY_DIGITS },
    onSubmit: async ({ value }) => {
      const code = value.digits.join('');
      if (code.length < OTP_LENGTH || session.blocked || busy) return;
      setPendingAction(OtpAction.VERIFY);
      const error = await onVerify(code);
      setPendingAction(null);
      if (!error) {
        onClose();
        toast.success(t('otp.success'), {
          description: t('otp.successDescription', { address: truncateHex(address) })
        });
        return;
      }
      if (error === PayoutWalletErrorCode.WRONG_CODE) {
        session.recordFailure();
        focusOtpDigit(digitRefs, 0);
      } else if (CODE_DEAD_ERRORS.has(error)) {
        session.markDead(error);
      } else {
        setServerError(error);
      }
    }
  });

  React.useEffect(() => {
    focusOtpDigit(digitRefs, 0);
  }, [session.sentAt]);

  async function handleResend(): Promise<void> {
    setPendingAction(OtpAction.RESEND);
    const error = await onResend();
    setPendingAction(null);
    if (error) {
      setServerError(error);
      return;
    }
    session.restart();
    setServerError(null);
    form.reset();
    toast(t('otp.resent', { email: maskedEmail }));
  }

  function clearErrors(): void {
    session.clearWrong();
    setServerError(null);
  }

  let otpMessage: string | null = null;
  if (serverError) otpMessage = t(`serverErrors.${serverError}`);
  else if (session.locked) otpMessage = t('otp.locked', { max: OTP_MAX_ATTEMPTS });
  else if (session.deadReason === PayoutWalletErrorCode.NO_ACTIVE_CODE) {
    otpMessage = t('otp.noActiveCode');
  } else if (session.expired) otpMessage = t('otp.expired');
  else if (session.wrong) {
    otpMessage = t('otp.wrong', { count: Math.max(1, OTP_MAX_ATTEMPTS - session.attempts) });
  }

  return { form, digitRefs, session, pendingAction, handleResend, clearErrors, otpMessage };
}
