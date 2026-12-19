import type { AnalyticsOverviewDto, WalletTreeDto } from './schema';
import { METRICS_LABEL } from './constants';
import { toTier } from './tier';
import {
  Tier,
  type MetricsResponse,
  type TreeEdge,
  type TreeNode,
  type TreeResponse
} from './types';

export function buildEdgeId(source: string, target: string): string {
  return `edge-${source}-${target}`;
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
  const viewerEmail = viewer.user_email ?? '';
  const nodes: TreeNode[] = [
    {
      id: viewer.id,
      label: viewer.user_name || viewerEmail || viewer.id,
      email: viewerEmail,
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
    const downlineEmail = downline.user_email ?? '';
    nodes.push({
      id: downline.id,
      label: downline.user_name || downlineEmail || downline.id,
      email: downlineEmail,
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
