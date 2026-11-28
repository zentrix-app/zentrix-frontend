'use client';

import * as React from 'react';
import { useTranslations } from 'next-intl';

import { OtpAddressBlock, OtpStepFooter, OtpTimerRow } from './change-wallet-otp-parts';
import { OtpDigitInputs } from './otp-digit-inputs';
import { useChangeWalletOtp } from './use-change-wallet-otp';

interface ChangeWalletOtpStepProps {
  address: string;
  maskedEmail: string;
  onEditAddress: () => void;
  onVerified: (address: string) => void;
  onClose: () => void;
}

export function ChangeWalletOtpStep({
  address,
  maskedEmail,
  onEditAddress,
  onVerified,
  onClose
}: ChangeWalletOtpStepProps) {
  const t = useTranslations('settingsCenter.walletDialog');
  const messageId = `${React.useId()}-otp-msg`;
  const { form, digitRefs, session, handleResend, otpMessage } = useChangeWalletOtp({
    address,
    maskedEmail,
    onVerified,
    onClose
  });
  const { wrong, locked, blocked } = session;

  return (
    <form
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        event.stopPropagation();
        form.handleSubmit();
      }}
    >
      <div className='flex flex-col gap-4 p-5'>
        <OtpAddressBlock address={address} onEditAddress={onEditAddress} />
        <fieldset className='m-0 border-0 p-0'>
          <legend className='mb-2 p-0 text-[13px] font-semibold'>{t('otp.legend')}</legend>
          <form.AppField name='digits'>
            {(field) => (
              <OtpDigitInputs
                digits={field.state.value}
                refs={digitRefs}
                invalid={wrong || locked}
                disabled={blocked}
                describedBy={otpMessage ? messageId : undefined}
                onDigitsChange={(next) => {
                  field.handleChange(next);
                  session.clearWrong();
                }}
              />
            )}
          </form.AppField>
          {otpMessage && (
            <div id={messageId} role='alert' className='text-z-down-text mt-2 text-[12px]'>
              {otpMessage}
            </div>
          )}
        </fieldset>
        <OtpTimerRow
          expired={session.expired}
          remaining={session.remaining}
          elapsed={session.elapsed}
          canResend={session.canResend}
          onResend={handleResend}
        />
      </div>
      <form.Subscribe selector={(state) => state.values.digits.join('').length}>
        {(codeLength) => (
          <OtpStepFooter codeLength={codeLength} blocked={blocked} onClose={onClose} />
        )}
      </form.Subscribe>
    </form>
  );
}
