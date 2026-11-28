import { describe, expect, it } from 'bun:test';
import {
  createWithdrawAttemptKey,
  generateIdempotencyKey
} from '@/features/wallet-center/withdraw-attempt-key';

function counter() {
  let n = 0;
  return () => `key-${++n}`;
}

describe('withdraw idempotency key', () => {
  it('reuses the same key when the same withdrawal is retried', () => {
    const attempt = createWithdrawAttemptKey(counter());
    const first = attempt.keyFor(500, 'pw-1');
    expect(attempt.keyFor(500, 'pw-1')).toBe(first);
    expect(attempt.keyFor(500, 'pw-1')).toBe(first);
  });

  it('issues a new key when the amount or wallet changes', () => {
    const attempt = createWithdrawAttemptKey(counter());
    expect(attempt.keyFor(500, 'pw-1')).toBe('key-1');
    expect(attempt.keyFor(400, 'pw-1')).toBe('key-2');
    expect(attempt.keyFor(400, 'pw-2')).toBe('key-3');
  });

  it('issues a new key after a successful withdrawal resets it', () => {
    const attempt = createWithdrawAttemptKey(counter());
    const first = attempt.keyFor(500, 'pw-1');
    attempt.reset();
    expect(attempt.keyFor(500, 'pw-1')).not.toBe(first);
  });

  it('generates distinct prefixed keys', () => {
    const a = generateIdempotencyKey();
    const b = generateIdempotencyKey();
    expect(a.startsWith('wd-')).toBe(true);
    expect(a).not.toBe(b);
  });
});
