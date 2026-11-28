import type { AnalyticsOverviewDto, LegacyTreeDto, WalletTreeDto } from './schema';
import { BROKER_CARD_DEFAULTS, BROKER_CARD_STATUS_BY_ACTIVE, METRICS_LABEL } from './constants';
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

/** API share when present; undefined hides it instead of inventing a rate. */
function toRebateRate(value: string | number | null | undefined): number | undefined {
  if (value === null || value === undefined || value === '') return undefined;
  const rate = Number(value);
  return Number.isFinite(rate) ? rate : undefined;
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
      rebateRate: toRebateRate(viewer.rebate_rate),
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
      rebateRate: toRebateRate(downline.rebate_rate),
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

function toNumber(value: unknown): number {
  const num = Number(value);
  return Number.isFinite(num) ? num : 0;
}

/** Volume is in lots; the commission series carries no volume, so none is invented. */
export function mapAnalyticsOverview(dto: AnalyticsOverviewDto): MetricsResponse {
  const metrics = dto.data?.metrics || dto.metrics;
  const commission = dto.data?.commission || dto.commission;

  return {
    stats: {
      volume: toNumber(metrics?.totalVolume),
      rebate: toNumber(commission?.total),
      label: METRICS_LABEL.OVERVIEW
    },
    chart: (commission?.points ?? []).map((point) => ({
      name: point.date,
      profit: toNumber(point.value)
    }))
  };
}
