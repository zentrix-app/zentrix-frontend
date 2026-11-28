'use client';

import * as React from 'react';

import { OtpCodeField, OtpFormFooter } from './change-wallet-otp-code-field';
import { OtpAddressBlock, OtpTimerRow } from './change-wallet-otp-parts';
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
  const messageId = `${React.useId()}-otp-msg`;
  const { form, digitRefs, session, handleResend, otpMessage } = useChangeWalletOtp({
    address,
    maskedEmail,
    onVerified,
    onClose
  });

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
        <OtpCodeField
          form={form}
          digitRefs={digitRefs}
          session={session}
          otpMessage={otpMessage}
          messageId={messageId}
        />
        <OtpTimerRow
          expired={session.expired}
          remaining={session.remaining}
          elapsed={session.elapsed}
          canResend={session.canResend}
          onResend={handleResend}
        />
      </div>
      <OtpFormFooter form={form} blocked={session.blocked} onClose={onClose} />
    </form>
  );
}
