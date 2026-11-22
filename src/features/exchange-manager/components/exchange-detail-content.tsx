import { TierChildrenView } from './tier-children-view';
import { TierParentView } from './tier-parent-view';

interface ExchangeDetailContentProps {
  tier: 'F0' | 'F1' | 'F2';
  selectedExchangeId: string;
  referralCode: string | null;
  selectedNodeId: string | undefined;
  onSelectNode: (id: string | undefined, label: string | undefined) => void;
  selectedNodeLabel: string | undefined;
}

export function ExchangeDetailContent({
  tier,
  selectedExchangeId,
  referralCode,
  selectedNodeId,
  onSelectNode,
  selectedNodeLabel
}: ExchangeDetailContentProps) {
  if (tier === 'F2') {
    return (
      <TierChildrenView
        selectedExchangeId={selectedExchangeId}
        referralCode={referralCode}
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
      referralCode={referralCode}
      tier={tier}
    />
  );
}
