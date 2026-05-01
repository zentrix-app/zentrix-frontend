import type { UserTier } from '@/lib/types/domain';
import { Badge } from '@/components/ui/badge';

interface TierBadgeProps {
  tier: UserTier;
}

const tierConfig: Record<UserTier, { label: string; variant: 'default' | 'secondary' | 'outline' }> = {
  f0: { label: 'F0', variant: 'default' },
  f1: { label: 'F1', variant: 'secondary' },
  f2: { label: 'F2', variant: 'outline' },
};

export function TierBadge({ tier }: TierBadgeProps) {
  return <Badge variant={tierConfig[tier].variant}>{tierConfig[tier].label}</Badge>;
}