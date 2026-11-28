import { TIER_BY_VALUE } from './constants';
import { Tier } from './types';

/** Resolves a backend role/tier string to a `Tier`, using `fallback` for missing/unknown values. */
export function toTier(value: string | null | undefined, fallback: Tier = Tier.F0): Tier {
  return (value ? TIER_BY_VALUE.get(value) : undefined) ?? fallback;
}
