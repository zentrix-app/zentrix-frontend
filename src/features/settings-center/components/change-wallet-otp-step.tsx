'use client';

import * as React from 'react';

import type { PayoutWalletErrorCode } from '../payout-wallet-errors';
import { OtpCodeField, OtpFormFooter } from './change-wallet-otp-code-field';
import { OtpAddressBlock, OtpTimerRow } from './change-wallet-otp-parts';
import { OtpAction, useChangeWalletOtp } from './use-change-wallet-otp';

interface ChangeWalletOtpStepProps {
  address: string;
  maskedEmail: string;
  onEditAddress: () => void;
  // Each resolves to null on success or the mapped backend error
  onVerify: (code: string) => Promise<PayoutWalletErrorCode | null>;
  onResend: () => Promise<PayoutWalletErrorCode | null>;
  onClose: () => void;
}

export function ChangeWalletOtpStep({
  address,
  maskedEmail,
  onEditAddress,
  onVerify,
  onResend,
  onClose
}: ChangeWalletOtpStepProps) {
  const messageId = `${React.useId()}-otp-msg`;
  const { form, digitRefs, session, pendingAction, handleResend, clearErrors, otpMessage } =
    useChangeWalletOtp({ address, maskedEmail, onVerify, onResend, onClose });
  const busy = pendingAction !== null;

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
          onEdit={clearErrors}
        />
        <OtpTimerRow
          expired={session.expired}
          remaining={session.remaining}
          elapsed={session.elapsed}
          canResend={session.canResend && !busy}
          busy={busy}
          onResend={handleResend}
        />
      </div>
      <OtpFormFooter
        form={form}
        blocked={session.blocked || busy}
        verifying={pendingAction === OtpAction.VERIFY}
        onClose={onClose}
      />
    </form>
  );
}
