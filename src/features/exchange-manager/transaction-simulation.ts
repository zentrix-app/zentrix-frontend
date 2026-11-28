import { LIVE_TRANSACTION_PREFIX, TRANSACTION_SIMULATION as SIM } from './constants';
import type { Transaction } from './types';

type RandomSource = () => number;

const randomInt = (random: RandomSource, min: number, spread: number): number =>
  Math.floor(random() * spread) + min;

/** Fake realtime trade used by the "REALTIME" demo toggle; randomness and clock are injectable. */
export function createSimulatedTransaction(
  selectedNodeId: string | undefined,
  random: RandomSource = Math.random,
  now: Date = new Date()
): Transaction {
  const volume = randomInt(random, SIM.MIN_VOLUME, SIM.VOLUME_SPREAD);
  const trader = SIM.TRADERS[Math.floor(random() * SIM.TRADERS.length)];

  return {
    id: `${LIVE_TRANSACTION_PREFIX}-${randomInt(random, SIM.ID_MIN, SIM.ID_SPREAD)}`,
    userId: selectedNodeId || SIM.FALLBACK_USER_ID,
    userLabel: trader,
    volume,
    rebate: Math.floor(volume * SIM.REBATE_RATE),
    createdAt: now.toLocaleTimeString(SIM.TIME_LOCALE, {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit'
    }),
    quarter: SIM.QUARTER,
    month: SIM.MONTH,
    year: SIM.YEAR
  };
}
