import { Tier } from '../types';

export interface TierStyle {
  badgeClass: string;
  borderClass: string;
  bgHoverClass: string;
  textClass: string;
  dotClass: string;
  accentGlow: string;
}

export const TIER_STYLES: Record<Tier, TierStyle> = {
  [Tier.F0]: {
    badgeClass: 'bg-z-exchange/10 text-z-exchange border-z-exchange/30',
    borderClass: 'border-z-exchange/30 hover:border-z-exchange/60',
    bgHoverClass: 'hover:bg-z-exchange/5',
    textClass: 'text-z-exchange',
    dotClass: 'bg-z-exchange',
    accentGlow: 'shadow-z-exchange/10'
  },
  [Tier.F1]: {
    badgeClass: 'bg-primary/10 text-primary border-primary/30',
    borderClass: 'border-primary/30 hover:border-primary/60',
    bgHoverClass: 'hover:bg-primary/5',
    textClass: 'text-primary',
    dotClass: 'bg-primary',
    accentGlow: 'shadow-primary/10'
  },
  [Tier.F2]: {
    badgeClass: 'bg-z-primary/10 text-z-primary border-z-primary/30',
    borderClass: 'border-z-primary/30 hover:border-z-primary/60',
    bgHoverClass: 'hover:bg-z-primary/5',
    textClass: 'text-z-primary',
    dotClass: 'bg-z-primary',
    accentGlow: 'shadow-z-primary/10'
  }
};

/** Lighter badge tint used by the tier distribution summary. */
export const TIER_SUMMARY_BADGE_CLASS: Record<Tier, string> = {
  [Tier.F0]: 'bg-z-exchange/10 text-z-exchange border-z-exchange/30',
  [Tier.F1]: 'bg-primary/10 text-primary border-primary/30',
  [Tier.F2]: 'bg-z-primary/10 text-z-primary border-z-primary/30'
};

const MEMBER_BADGE_BY_TIER = new Map<Tier, { avatar: string; chip: string }>([
  [
    Tier.F1,
    {
      avatar: 'bg-z-av3-bg text-z-av3 border border-z-av3/20',
      chip: 'bg-z-av3-bg text-z-av3 border border-z-av3/10'
    }
  ]
]);
const DEFAULT_MEMBER_BADGE = {
  avatar: 'bg-primary/10 text-primary border border-primary/20',
  chip: 'bg-primary/10 text-primary border border-primary/10'
};

export function getMemberBadgeStyle(tier: Tier): { avatar: string; chip: string } {
  return MEMBER_BADGE_BY_TIER.get(tier) ?? DEFAULT_MEMBER_BADGE;
}
