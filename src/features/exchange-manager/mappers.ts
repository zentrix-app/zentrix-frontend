import type { AnalyticsOverviewDto, LegacyTreeDto, WalletTreeDto } from './schema';
import {
  BROKER_CARD_DEFAULTS,
  BROKER_CARD_STATUS_BY_ACTIVE,
  COMMISSION_TO_VOLUME_MULTIPLIER,
  F1_REBATE_RATE,
  METRICS_LABEL,
  TRADER_REBATE_RATE,
  TREE_ROOT_REBATE_RATE
} from './constants';
import { toTier } from './tier';
import {
  ExchangeCardStatus,
  Tier,
  type BrokerSummary,
  type ExchangeCard,
  type MetricsResponse,
  type TreeEdge,
  type TreeNode,
  type TreeResponse
} from './types';

export function buildEdgeId(source: string, target: string): string {
  return `edge-${source}-${target}`;
}

export function toExchangeCard(broker: BrokerSummary): ExchangeCard {
  return {
    id: broker.slug,
    name: broker.name,
    logo: broker.name.charAt(0).toUpperCase(),
    bgColor: BROKER_CARD_DEFAULTS.BG_COLOR,
    accentColor: BROKER_CARD_DEFAULTS.ACCENT_COLOR,
    status: BROKER_CARD_STATUS_BY_ACTIVE.get(broker.isActive) ?? ExchangeCardStatus.NONE,
    accountsCount: BROKER_CARD_DEFAULTS.ACCOUNTS_COUNT,
    volumeWeekly: BROKER_CARD_DEFAULTS.VOLUME_WEEKLY,
    commissionRate: BROKER_CARD_DEFAULTS.COMMISSION_RATE
  };
}

export function mapWalletTree(dto: WalletTreeDto): TreeResponse {
  const { viewer } = dto;
  const viewerTier = toTier(viewer.role, Tier.F0);
  const nodes: TreeNode[] = [
    {
      id: viewer.id,
      label: viewer.user_name || viewer.user_email,
      email: viewer.user_email,
      type: viewerTier,
      tier: viewerTier,
      tierLabel: viewerTier,
      volume: 0,
      rebateRate: TREE_ROOT_REBATE_RATE,
      walletAddress: null
    }
  ];
  const edges: TreeEdge[] = [];

  for (const downline of dto.downlines ?? []) {
    const tier = toTier(downline.role, Tier.F1);
    const parentId = downline.parent_tenant_user_id ?? undefined;
    nodes.push({
      id: downline.id,
      label: downline.user_name || downline.user_email,
      email: downline.user_email,
      type: tier,
      tier,
      tierLabel: tier,
      volume: 0,
      parentId,
      rebateRate: downline.role === Tier.F1 ? F1_REBATE_RATE : TRADER_REBATE_RATE,
      walletAddress: null
    });
    if (parentId) {
      edges.push({ id: buildEdgeId(parentId, downline.id), source: parentId, target: downline.id });
    }
  }

  return { nodes, edges };
}

export function mapLegacyTree(dto: LegacyTreeDto): TreeResponse {
  const parentByTarget = new Map<string, string>();
  for (const edge of dto.edges) {
    if (!parentByTarget.has(edge.target)) parentByTarget.set(edge.target, edge.source);
  }

  const nodes = dto.nodes.map<TreeNode>((node) => {
    const tierLabel = toTier(node.tier?.toUpperCase(), Tier.F2);
    return {
      ...node,
      tier: tierLabel,
      tierLabel,
      type: tierLabel,
      label: node.email,
      volume: 0,
      parentId: parentByTarget.get(node.id)
    };
  });
  const edges = dto.edges.map((edge) => ({ ...edge, id: buildEdgeId(edge.source, edge.target) }));

  return { nodes, edges };
}

/** Returns null when the analytics payload carries no metrics (caller falls back to legacy). */
export function mapAnalyticsOverview(dto: AnalyticsOverviewDto): MetricsResponse | null {
  const metrics = dto.data?.metrics || dto.metrics;
  if (!metrics) return null;
  const commission = dto.data?.commission || dto.commission;

  return {
    stats: {
      volume: Number(metrics.totalVolume) || 0,
      rebate: Number(commission?.total) || 0,
      label: METRICS_LABEL.OVERVIEW
    },
    chart: (commission?.points ?? []).map((point) => ({
      name: point.date,
      volume: Number(point.value) * COMMISSION_TO_VOLUME_MULTIPLIER,
      profit: Number(point.value)
    }))
  };
}
