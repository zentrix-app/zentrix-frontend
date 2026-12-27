import { Tier } from '../types';
import { TierChildrenView } from './tier-children-view';
import { TierParentView } from './tier-parent-view';

interface ExchangeDetailContentProps {
  tier: Tier;
  selectedExchangeId: string;
  hasNoAgent: boolean;
  selectedNodeId: string | undefined;
  onSelectNode: (id: string | undefined, label: string | undefined) => void;
  selectedNodeLabel: string | undefined;
}

export function ExchangeDetailContent({
  tier,
  selectedExchangeId,
  hasNoAgent,
  selectedNodeId,
  onSelectNode,
  selectedNodeLabel
}: ExchangeDetailContentProps) {
  if (tier === Tier.F2) {
    return (
      <TierChildrenView
        selectedExchangeId={selectedExchangeId}
        hasNoAgent={hasNoAgent}
        selectedNodeId={selectedNodeId}
        selectedNodeLabel={selectedNodeLabel}
      />
    );
  }

  return (
    <TierParentView
      selectedExchangeId={selectedExchangeId}
      selectedNodeId={selectedNodeId}
      selectedNodeLabel={selectedNodeLabel}
      onSelectNode={onSelectNode}
      tier={tier}
    />
  );
}
