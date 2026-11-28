import React from 'react';
import { afterEach, describe, expect, it, mock } from 'bun:test';
import { renderToStaticMarkup } from 'react-dom/server';
import { Dialog } from '@/components/ui/dialog';
import { echoTranslator } from '../helpers/element-tree';

mock.module('next-intl', () => ({ useTranslations: echoTranslator, useLocale: () => 'en' }));

const sessionModule = await import('@/features/settings-center/components/use-otp-session');
const formModule = await import('@/components/ui/tanstack-form');
// Snapshot the originals: mock.module patches the live module bindings.
const realSession = { ...sessionModule };
const realForm = { ...formModule };

type SessionOverride = Partial<ReturnType<typeof realSession.useOtpSession>>;

const FIXED_ELAPSED_SECONDS = 0;
const FIXED_REMAINING_SECONDS = 900;
let sessionOverride: SessionOverride | null = null;
let digitsOverride: string[] | null = null;

// Delegate to the real modules; only pin time and inject state while a test sets an override.
mock.module('@/features/settings-center/components/use-otp-session', () => ({
  ...realSession,
  useOtpSession: () => {
    const session = realSession.useOtpSession();
    if (!sessionOverride) return session;
    return {
      ...session,
      elapsed: FIXED_ELAPSED_SECONDS,
      remaining: FIXED_REMAINING_SECONDS,
      ...sessionOverride
    };
  }
}));
mock.module('@/components/ui/tanstack-form', () => ({
  ...realForm,
  useAppForm: (options: Parameters<typeof realForm.useAppForm>[0]) =>
    realForm.useAppForm(
      digitsOverride ? { ...options, defaultValues: { digits: digitsOverride } } : options
    )
}));

const { ChangeWalletOtpStep } =
  await import('@/features/settings-center/components/change-wallet-otp-step');

const ADDRESS = `0x${'ab'.repeat(20)}`;
const FULL_CODE = ['1', '2', '3', '4', '5', '6'];
const PARTIAL_CODE = ['1', '2', '3', '', '', ''];

function renderStep(): string {
  return renderToStaticMarkup(
    <Dialog open>
      <ChangeWalletOtpStep
        address={ADDRESS}
        maskedEmail='u***r@zentrix.io'
        onEditAddress={() => {}}
        onVerify={async () => null}
        onResend={async () => null}
        onClose={() => {}}
      />
    </Dialog>
  );
}

function arrange(session: SessionOverride | null, digits: string[] | null = null): string {
  sessionOverride = session;
  digitsOverride = digits;
  return renderStep();
}

afterEach(() => {
  sessionOverride = null;
  digitsOverride = null;
});

describe('ChangeWalletOtpStep markup', () => {
  it('initial state', () => {
    expect(arrange({})).toMatchSnapshot();
  });

  it('partial digits entered', () => {
    expect(arrange({}, PARTIAL_CODE)).toMatchSnapshot();
  });

  it('full code entered', () => {
    expect(arrange({}, FULL_CODE)).toMatchSnapshot();
  });

  it('wrong code error', () => {
    expect(arrange({ wrong: true, attempts: 1 }, FULL_CODE)).toMatchSnapshot();
  });

  it('expired session', () => {
    expect(
      arrange({ expired: true, blocked: true, canResend: true, remaining: 0 })
    ).toMatchSnapshot();
  });

  it('locked session', () => {
    expect(
      arrange({ locked: true, blocked: true, canResend: true, attempts: 5 }, FULL_CODE)
    ).toMatchSnapshot();
  });
});

describe('ChangeWalletOtpStep behavior', () => {
  const SUBMIT_DISABLED = /<button[^>]*type="submit"[^>]*disabled=""/;

  it('keeps verify disabled until six digits are entered', () => {
    expect(arrange({}, PARTIAL_CODE)).toMatch(SUBMIT_DISABLED);
    expect(arrange({}, FULL_CODE)).not.toMatch(SUBMIT_DISABLED);
  });

  it('renders an alert region linked to the inputs when there is an error', () => {
    const html = arrange({ wrong: true, attempts: 1 }, FULL_CODE);
    expect(html).toContain('role="alert"');
    expect(html).toContain('settingsCenter.walletDialog.otp.wrong');
    expect(html).toMatch(/aria-describedby="[^"]*-otp-msg"/);
  });

  it('keeps verify disabled when the session is blocked even with a full code', () => {
    expect(arrange({ locked: true, blocked: true }, FULL_CODE)).toMatch(SUBMIT_DISABLED);
  });
});
