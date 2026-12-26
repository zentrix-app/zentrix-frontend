import * as React from 'react';
import {
  MS_PER_SECOND,
  OTP_MAX_ATTEMPTS,
  OTP_RESEND_AFTER_SECONDS,
  OTP_TICK_MS,
  OTP_TTL_SECONDS
} from '../constants';
import { PayoutWalletErrorCode } from '../payout-wallet-errors';

/** Tracks OTP expiry, resend cooldown and failed attempts for one verification session. */
export function useOtpSession() {
  const [attempts, setAttempts] = React.useState(0);
  const [wrong, setWrong] = React.useState(false);
  // Backend said the current code is unusable (expired, too many attempts, none active)
  const [deadReason, setDeadReason] = React.useState<PayoutWalletErrorCode | null>(null);
  const [sentAt, setSentAt] = React.useState(() => Date.now());
  const [now, setNow] = React.useState(() => Date.now());

  React.useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), OTP_TICK_MS);
    return () => window.clearInterval(id);
  }, []);

  const elapsed = (now - sentAt) / MS_PER_SECOND;
  const remaining = OTP_TTL_SECONDS - elapsed;
  const locked =
    attempts >= OTP_MAX_ATTEMPTS || deadReason === PayoutWalletErrorCode.ATTEMPTS_EXCEEDED;
  const expired = remaining <= 0 || (deadReason !== null && !locked);
  const blocked = locked || expired;
  const canResend = blocked || elapsed >= OTP_RESEND_AFTER_SECONDS;

  function restart(): void {
    const ts = Date.now();
    setSentAt(ts);
    setNow(ts);
    setAttempts(0);
    setWrong(false);
    setDeadReason(null);
  }

  function recordFailure(): void {
    setAttempts(attempts + 1);
    setWrong(true);
  }

  return {
    attempts,
    wrong,
    deadReason,
    sentAt,
    elapsed,
    remaining,
    expired,
    locked,
    blocked,
    canResend,
    clearWrong: () => setWrong(false),
    markDead: setDeadReason,
    restart,
    recordFailure
  };
}
