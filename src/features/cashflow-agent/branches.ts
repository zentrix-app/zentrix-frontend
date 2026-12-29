import { toMetric } from '@/features/network/mappers';
import type { DownlineTreeDto, TreeNodeDto } from '@/features/network/schema';
import { mapFlow } from '@/features/network/split';
import { NetworkRole, type NetworkOverview } from '@/features/network/types';
import { PersonaTier } from '@/lib/view-persona';
import {
  BRANCH_CLAWBACK_CRITICAL_RATIO,
  HIGH_RATE_THRESHOLD_PERCENT,
  LOW_VOLUME_LOTS_THRESHOLD,
  TOP_BRANCHES_LIMIT,
  TOP_PERFORMER_LOTS,
  TOP_PERFORMER_SHARE_PERCENT
} from './constants';
import { CashflowHealthStatus, DealEfficiencyFlag } from './enums';
import { toNumber } from './trade-flow';
import type { ClawbackAnalysis, DownlineCashflowNode } from './types';

function resolveBranchFlag(params: {
  tier: PersonaTier;
  rate: number | null;
  volumeLots: number;
  sharePercent: number;
}): DealEfficiencyFlag {
  if (params.tier === PersonaTier.F0 && params.rate === null) {
    return DealEfficiencyFlag.NO_DEAL;
  }
  if (
    params.rate !== null &&
    params.rate >= HIGH_RATE_THRESHOLD_PERCENT &&
    params.volumeLots < LOW_VOLUME_LOTS_THRESHOLD
  ) {
    return DealEfficiencyFlag.HIGH_RATE_LOW_VOL;
  }
  if (
    params.sharePercent >= TOP_PERFORMER_SHARE_PERCENT ||
    params.volumeLots >= TOP_PERFORMER_LOTS
  ) {
    return DealEfficiencyFlag.TOP_PERFORMER;
  }
  return DealEfficiencyFlag.BALANCED;
}

export function buildBranches(params: {
  tier: PersonaTier;
  tree: DownlineTreeDto | null;
  networkOverview?: NetworkOverview | null;
  viewerR2Rate?: number | null;
  clawback: ClawbackAnalysis;
}): DownlineCashflowNode[] {
  const { tier, tree, networkOverview, viewerR2Rate, clawback } = params;
  if (tier === PersonaTier.F2 || !tree?.downlines?.length) return [];

  const targetRole = tier === PersonaTier.F0 ? NetworkRole.F1 : NetworkRole.F2;
  const f2ByParent = new Map<string, TreeNodeDto[]>();
  const agentMetaMap = new Map((networkOverview?.agents ?? []).map((agent) => [agent.id, agent]));
  const offenderById = new Map(clawback.offenders.map((o) => [o.id, o]));

  for (const node of tree.downlines) {
    if (node.role === NetworkRole.F2 && node.parent_tenant_user_id) {
      const bucket = f2ByParent.get(node.parent_tenant_user_id) ?? [];
      bucket.push(node);
      f2ByParent.set(node.parent_tenant_user_id, bucket);
    }
  }

  const directNodes = tree.downlines.filter((node) => node.role === targetRole);
  const rawNodes = directNodes.map((node, index) => {
    const children = f2ByParent.get(node.id) ?? [];
    const childCommission = children.reduce(
      (sum, child) => sum + toNumber(child.total_commission),
      0
    );
    // total_lots of an F1 includes their traders; total_commission is the member's own
    const volumeLots = toNumber(node.total_lots);
    const flow = mapFlow(node.flow, tier === PersonaTier.F0 ? 'F0' : NetworkRole.F1);
    const flowCommission = tier === PersonaTier.F0 ? flow?.branch : flow?.trader;
    const commissionUsd = flowCommission ?? toNumber(node.total_commission) + childCommission;
    const agentMeta = agentMetaMap.get(node.id);
    const r1Rate = tier === PersonaTier.F0 ? (agentMeta?.r1 ?? null) : null;
    const r2Rate = tier === PersonaTier.F0 ? (agentMeta?.r2 ?? null) : (viewerR2Rate ?? null);

    return {
      id: node.id,
      name: node.user_name || `${targetRole} #${index + 1}`,
      role: targetRole,
      volumeLots,
      commissionUsd,
      // Null for an F1 without a split: older backends send this field to an F0 only
      viewerUsd: flow ? flow.mine : toMetric(node.viewer_commission),
      clawbackUsd: offenderById.get(node.id)?.clawbackUsd ?? 0,
      r1Rate,
      r2Rate
    };
  });

  const totalCommission = rawNodes.reduce((sum, item) => sum + item.commissionUsd, 0);
  const totalVolume = rawNodes.reduce((sum, item) => sum + item.volumeLots, 0);

  return rawNodes
    .map((item) => {
      const sharePercent =
        totalCommission > 0
          ? (item.commissionUsd / totalCommission) * 100
          : totalVolume > 0
            ? (item.volumeLots / totalVolume) * 100
            : 0;
      const spreadMarginPct =
        tier === PersonaTier.F0 && item.r1Rate !== null
          ? Number((100 - item.r1Rate).toFixed(1))
          : tier === PersonaTier.F1 && item.r2Rate !== null
            ? Number((100 - item.r2Rate).toFixed(1))
            : null;
      const efficiencyFlag = resolveBranchFlag({
        tier,
        rate: tier === PersonaTier.F0 ? item.r1Rate : item.r2Rate,
        volumeLots: item.volumeLots,
        sharePercent
      });
      const health =
        item.clawbackUsd > 0 &&
        item.clawbackUsd >=
          (offenderById.get(item.id)?.grossUsd ?? 0) * BRANCH_CLAWBACK_CRITICAL_RATIO
          ? CashflowHealthStatus.CRITICAL
          : item.volumeLots <= 0 && item.commissionUsd <= 0
            ? CashflowHealthStatus.WATCH
            : CashflowHealthStatus.HEALTHY;

      return {
        ...item,
        sharePercent: Number(sharePercent.toFixed(1)),
        spreadMarginPct,
        efficiencyFlag,
        health
      };
    })
    .toSorted((a, b) => b.commissionUsd - a.commissionUsd || b.volumeLots - a.volumeLots)
    .slice(0, TOP_BRANCHES_LIMIT);
}
