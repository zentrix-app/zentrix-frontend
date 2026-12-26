import { PersonaTierEnum, type PersonaTier } from '@/lib/view-persona';
import { DOWNLINE_PROMPT_PRESETS, PERSONAL_PROMPT_PRESETS } from './constants';
import { CashflowDataSource, CashflowPeriod, ChatMessageRole, ChatTone } from './enums';
import type { CashflowBriefingDto, CashflowChatReplyDto } from './schema';
import type { CashflowBriefing, CashflowChatMessage } from './types';

export function mapBriefingDto(
  dto: CashflowBriefingDto,
  tier: PersonaTier,
  period: CashflowPeriod
): CashflowBriefing {
  const defaultPrompts =
    tier === PersonaTierEnum.F2 ? [...PERSONAL_PROMPT_PRESETS] : [...DOWNLINE_PROMPT_PRESETS];

  return {
    generatedAt: dto.generated_at ?? new Date().toISOString(),
    period: dto.period ?? period,
    tier,
    source: CashflowDataSource.AI_BACKEND,
    healthScore: dto.health_score,
    healthStatus: dto.health_status,
    headlineKey: 'briefing.customHeadline',
    headlineParams: {},
    customHeadline: dto.headline,
    viewerR2Rate: dto.viewer_r2_rate ?? null,
    summary: {
      totalCommission: dto.summary.total_commission,
      grossCommission: dto.summary.gross_commission,
      clawbackLoss: dto.summary.clawback_loss,
      clawbackRatePercent: dto.summary.clawback_rate_percent,
      totalVolumeLots: dto.summary.total_volume_lots,
      availableBalance: dto.summary.available_balance,
      heldBalance: dto.summary.held_balance,
      pendingPayout: dto.summary.pending_payout,
      withdrawnTotal: dto.summary.withdrawn_total,
      netCashflow: dto.summary.net_cashflow,
      dailyRunRateUsd: dto.summary.daily_run_rate_usd,
      projected30dUsd: dto.summary.projected_30d_usd,
      momentumPct: dto.summary.momentum_pct ?? null,
      activeBranchesCount: dto.summary.active_branches_count,
      unlinkedCount: dto.summary.unlinked_count,
      currency: dto.summary.currency
    },
    playbook: dto.playbook.map((item) => ({
      id: item.id,
      severity: item.severity,
      category: item.category,
      titleKey: 'insights.custom',
      summaryKey: 'insights.custom',
      params: {},
      customTitle: item.title,
      customSummary: item.summary,
      impactUsd: item.impact_usd ?? undefined,
      metricValue: item.metric_value ?? undefined,
      href: item.href ?? undefined,
      branchId: item.branch_id ?? undefined,
      branchName: item.branch_name ?? undefined
    })),
    branches: dto.branches.map((b) => ({
      id: b.id,
      name: b.name,
      code: b.code,
      role: b.role,
      volumeLots: b.volume_lots,
      commissionUsd: b.commission_usd,
      clawbackUsd: b.clawback_usd,
      sharePercent: b.share_percent,
      r1Rate: b.r1_rate ?? null,
      r2Rate: b.r2_rate ?? null,
      spreadMarginPct: b.spread_margin_pct ?? null,
      efficiencyFlag: b.efficiency_flag,
      health: b.health,
      subMemberCount: b.sub_member_count
    })),
    clawback: dto.clawback
      ? {
          totalLossUsd: dto.clawback.total_loss_usd,
          grossUsd: dto.clawback.gross_usd,
          ratePercent: dto.clawback.rate_percent,
          affectedTradesCount: dto.clawback.affected_trades_count,
          bySymbol: dto.clawback.by_symbol.map((s) => ({
            symbol: s.symbol,
            clawbackUsd: s.clawback_usd,
            grossUsd: s.gross_usd,
            erosionPercent: s.erosion_percent,
            clawbackCount: s.clawback_count,
            href: s.href
          })),
          offenders: dto.clawback.offenders.map((o) => ({
            id: o.id,
            name: o.name,
            branchName: o.branch_name ?? undefined,
            clawbackUsd: o.clawback_usd,
            clawbackCount: o.clawback_count,
            href: o.href
          }))
        }
      : {
          totalLossUsd: dto.summary.clawback_loss,
          grossUsd: dto.summary.gross_commission,
          ratePercent: dto.summary.clawback_rate_percent,
          affectedTradesCount: 0,
          bySymbol: [],
          offenders: []
        },
    churnSignals: dto.churn_signals.map((c) => ({
      id: c.id,
      name: c.name,
      type: c.type,
      recent7dUsd: c.recent_7d_usd,
      prior7dUsd: c.prior_7d_usd,
      dropPercent: c.drop_percent ?? null,
      atRiskUsd: c.at_risk_usd,
      href: c.href
    })),
    symbolMix: dto.symbol_mix.map((s) => ({
      symbol: s.symbol,
      lots: s.lots,
      netRebateUsd: s.net_rebate_usd,
      clawbackUsd: s.clawback_usd,
      sharePercent: s.share_percent,
      tradesCount: s.trades_count,
      href: s.href
    })),
    suggestedPrompts:
      dto.suggested_prompts.length > 0
        ? dto.suggested_prompts.map((p) => ({
            id: p.id,
            labelKey: 'prompts.custom',
            promptKey: 'prompts.custom',
            customLabel: p.label,
            customPrompt: p.prompt
          }))
        : defaultPrompts
  };
}

export function mapChatReplyDto(dto: CashflowChatReplyDto): CashflowChatMessage {
  return {
    id: dto.id ?? `ai-reply-${Date.now()}`,
    role: ChatMessageRole.ASSISTANT,
    content: dto.content,
    createdAt: dto.created_at ?? new Date().toISOString(),
    source: CashflowDataSource.AI_BACKEND,
    highlights: dto.highlights?.map((h) => ({
      label: h.label,
      value: h.value,
      tone: h.tone ?? ChatTone.NEU
    })),
    table: dto.table,
    followUps: dto.follow_ups
  };
}
