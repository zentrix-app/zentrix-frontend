import { useTranslations } from 'next-intl';

import { OtpStepFooter } from './change-wallet-otp-parts';
import { OtpDigitInputs } from './otp-digit-inputs';
import type { useChangeWalletOtp } from './use-change-wallet-otp';

type OtpState = ReturnType<typeof useChangeWalletOtp>;
type OtpForm = OtpState['form'];

interface OtpCodeFieldProps {
  form: OtpForm;
  digitRefs: OtpState['digitRefs'];
  session: OtpState['session'];
  otpMessage: OtpState['otpMessage'];
  messageId: string;
  // Typing clears the wrong-code and server error messages
  onEdit: () => void;
}

export function OtpCodeField({
  form,
  digitRefs,
  session,
  otpMessage,
  messageId,
  onEdit
}: OtpCodeFieldProps) {
  const t = useTranslations('settingsCenter.walletDialog');
  return (
    <fieldset className='m-0 border-0 p-0'>
      <legend className='mb-2 p-0 text-[13px] font-semibold'>{t('otp.legend')}</legend>
      <form.AppField name='digits'>
        {(field) => (
          <OtpDigitInputs
            digits={field.state.value}
            refs={digitRefs}
            invalid={session.wrong || session.locked}
            disabled={session.blocked}
            describedBy={otpMessage ? messageId : undefined}
            onDigitsChange={(next) => {
              field.handleChange(next);
              onEdit();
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
  );
}

interface OtpFormFooterProps {
  form: OtpForm;
  blocked: boolean;
  verifying: boolean;
  onClose: () => void;
}

export function OtpFormFooter({ form, blocked, verifying, onClose }: OtpFormFooterProps) {
  return (
    <form.Subscribe selector={(state) => state.values.digits.join('').length}>
      {(codeLength) => (
        <OtpStepFooter
          codeLength={codeLength}
          blocked={blocked}
          verifying={verifying}
          onClose={onClose}
        />
      )}
    </form.Subscribe>
  );
}
