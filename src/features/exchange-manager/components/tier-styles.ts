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
    badgeClass: 'bg-amber-500/15 text-amber-400 border-amber-500/30',
    borderClass: 'border-amber-500/30 hover:border-amber-500/60',
    bgHoverClass: 'hover:bg-amber-500/5',
    textClass: 'text-amber-400',
    dotClass: 'bg-amber-500',
    accentGlow: 'shadow-amber-500/10'
  },
  [Tier.F1]: {
    badgeClass: 'bg-primary/15 text-primary border-primary/30',
    borderClass: 'border-primary/30 hover:border-primary/60',
    bgHoverClass: 'hover:bg-primary/5',
    textClass: 'text-primary',
    dotClass: 'bg-primary',
    accentGlow: 'shadow-primary/10'
  },
  [Tier.F2]: {
    badgeClass: 'bg-z-primary/15 text-z-primary border-z-primary/30',
    borderClass: 'border-z-primary/30 hover:border-z-primary/60',
    bgHoverClass: 'hover:bg-z-primary/5',
    textClass: 'text-z-primary',
    dotClass: 'bg-z-primary',
    accentGlow: 'shadow-z-primary/10'
  }
};

/** Lighter badge tint used by the tier distribution summary. */
export const TIER_SUMMARY_BADGE_CLASS: Record<Tier, string> = {
  [Tier.F0]: 'bg-amber-500/10 text-amber-400 border-amber-500/30',
  [Tier.F1]: 'bg-primary/10 text-primary border-primary/30',
  [Tier.F2]: 'bg-z-primary/10 text-z-primary border-z-primary/30'
};

const MEMBER_BADGE_BY_TIER = new Map<Tier, { avatar: string; chip: string }>([
  [
    Tier.F1,
    {
      avatar: 'bg-indigo-500/15 text-indigo-400 border border-indigo-500/20',
      chip: 'bg-indigo-500/10 text-indigo-400 border border-indigo-500/10'
    }
  ]
]);
const DEFAULT_MEMBER_BADGE = {
  avatar: 'bg-primary/15 text-primary border border-primary/20',
  chip: 'bg-primary/10 text-primary border border-primary/10'
};

export function getMemberBadgeStyle(tier: Tier): { avatar: string; chip: string } {
  return MEMBER_BADGE_BY_TIER.get(tier) ?? DEFAULT_MEMBER_BADGE;
}
