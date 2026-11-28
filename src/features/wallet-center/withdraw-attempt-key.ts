export function generateIdempotencyKey(): string {
  const cryptoApi = globalThis.crypto;
  if (cryptoApi?.randomUUID) return `wd-${cryptoApi.randomUUID()}`;
  return `wd-${Date.now()}-${Math.random().toString(36).slice(2, 12)}`;
}

export interface WithdrawAttemptKey {
  // Same amount + wallet returns the same key until reset, so retries dedupe server-side
  keyFor: (amount: number, walletId: string) => string;
  reset: () => void;
}

export function createWithdrawAttemptKey(
  generate: () => string = generateIdempotencyKey
): WithdrawAttemptKey {
  let key: string | null = null;
  let signature: string | null = null;

  return {
    keyFor(amount, walletId) {
      const next = `${walletId}:${amount}`;
      if (key === null || signature !== next) {
        key = generate();
        signature = next;
      }
      return key;
    },
    reset() {
      key = null;
      signature = null;
    }
  };
}
