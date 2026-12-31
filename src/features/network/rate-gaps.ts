import type { MyRatesDto } from './schema';
import { NetworkRole, RateGap } from './types';

/** An F0 is in no deal as a receiver, so nothing is missing for them. */
export function mapRateGaps({ role, received, given, earns }: MyRatesDto): RateGap[] {
  if (role === NetworkRole.F2) return earns ? [] : [RateGap.NO_REBATE];
  if (role !== NetworkRole.F1) return [];
  return [...(received ? [] : [RateGap.NO_R1]), ...(given ? [] : [RateGap.NO_R2])];
}
