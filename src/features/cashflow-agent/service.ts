import { OVERVIEW_PARSE_CONTEXT } from '@/features/home/constants';
import { overviewResponseSchema, type OverviewDto } from '@/features/home/schema';
import { toRate } from '@/features/network/mappers';
import type { DownlineTreeDto } from '@/features/network/schema';
import { networkService } from '@/features/network/service';
import type { NetworkOverview } from '@/features/network/types';
import { buildMemberDirectory, enrichTradesWithMembers } from '@/features/trades/ledger';
import { tradesService } from '@/features/trades/service';
import { TradeFetchStatus, type TradeListItem } from '@/features/trades/types';
import { walletService } from '@/features/wallet-center/service';
import type { WalletBalanceDto, WithdrawalRecordDto } from '@/features/wallet-center/types';
import { ApiError, BaseService, type RequestOptions } from '@/lib/services/base.service';
import { parseResponse } from '@/lib/services/parse';
import { PersonaTierEnum, type PersonaTier } from '@/lib/view-persona';
import { synthesizeCashflowChatReply } from './analyzer';
import {
  AI_API_BASE_PATH,
  AI_BRIEFING_ENDPOINT,
  AI_CHAT_ENDPOINT,
  ANALYTICS_OVERVIEW_PATH,
  DOWNLINE_PROMPT_PRESETS,
  FALLBACK_HTTP_STATUSES,
  INTEL_TRADES_SAMPLE_LIMIT,
  MAX_CHAT_HISTORY_CONTEXT,
  PERSONAL_PROMPT_PRESETS
} from './constants';
import { CashflowDataSource, CashflowPeriod, ChatMessageRole, ChatTone } from './enums';
import {
  CashflowBriefingDtoSchema,
  CashflowChatReplyDtoSchema,
  type CashflowBriefingDto,
  type CashflowChatReplyDto
} from './schema';
import { synthesizeCashflowBriefing } from './synthesizer';
import type {
  CashflowBriefing,
  CashflowBriefingRequest,
  CashflowChatMessage,
  CashflowChatRequest
} from './types';

function shouldFallbackToSynthesis(err: unknown): boolean {
  if (err instanceof ApiError) {
    return FALLBACK_HTTP_STATUSES.has(err.statusCode);
  }
  return false;
}

function mapBriefingDto(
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

function mapChatReplyDto(dto: CashflowChatReplyDto): CashflowChatMessage {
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

export class CashflowAgentService extends BaseService {
  constructor() {
    super(AI_API_BASE_PATH);
  }

  private async fetchOverviewSafe(
    tenantId: string,
    tenantUserId: string,
    options?: RequestOptions
  ): Promise<OverviewDto | null> {
    const res = await fetch(
      `${ANALYTICS_OVERVIEW_PATH}/${tenantId}/${tenantUserId}`,
      options?.signal ? { signal: options.signal } : undefined
    ).catch(() => null);
    if (!res?.ok) return null;
    const json = await res.json().catch(() => null);
    const payload = json && typeof json === 'object' && 'data' in json ? json.data : json;
    return parseResponse(overviewResponseSchema, payload, OVERVIEW_PARSE_CONTEXT);
  }

  private async buildLiveBriefing(
    request: CashflowBriefingRequest,
    options?: RequestOptions
  ): Promise<CashflowBriefing> {
    const { tenantId, tenantUserId, tier, period } = request;

    const [
      treeResult,
      networkOverviewResult,
      r2Result,
      overviewResult,
      balanceResult,
      withdrawalsResult,
      tradesResult
    ] = await Promise.allSettled([
      tier === PersonaTierEnum.F2
        ? Promise.resolve<DownlineTreeDto | null>(null)
        : networkService.getDownlineTree(tenantId, tenantUserId, options),
      tier === PersonaTierEnum.F0
        ? networkService.getNetworkOverview(tenantId, tenantUserId, options)
        : Promise.resolve<NetworkOverview | null>(null),
      tier === PersonaTierEnum.F1
        ? networkService.getCurrentR2(tenantId, tenantUserId, options)
        : Promise.resolve(null),
      this.fetchOverviewSafe(tenantId, tenantUserId, options),
      walletService.getBalances(tenantId, tenantUserId, options),
      walletService.getWithdrawals(tenantId, tenantUserId, options),
      tradesService.listTrades({ tenantId, tenantUserId }, INTEL_TRADES_SAMPLE_LIMIT, options)
    ]);

    const tree = treeResult.status === 'fulfilled' ? treeResult.value : null;
    const networkOverview =
      networkOverviewResult.status === 'fulfilled' ? networkOverviewResult.value : null;
    const viewerR2Rate =
      r2Result.status === 'fulfilled' ? toRate(r2Result.value?.rate, null) : null;
    const overview = overviewResult.status === 'fulfilled' ? overviewResult.value : null;
    const balance: WalletBalanceDto | null =
      balanceResult.status === 'fulfilled' ? balanceResult.value : null;
    const withdrawals: WithdrawalRecordDto[] =
      withdrawalsResult.status === 'fulfilled' ? withdrawalsResult.value : [];

    let trades: TradeListItem[] = [];
    if (tradesResult.status === 'fulfilled' && tradesResult.value.status === TradeFetchStatus.OK) {
      trades = enrichTradesWithMembers(
        tradesResult.value.trades,
        buildMemberDirectory(tree)
      ).trades;
    }

    return synthesizeCashflowBriefing({
      tier,
      period,
      nowIso: new Date().toISOString(),
      tree,
      networkOverview,
      viewerR2Rate,
      overview,
      balance,
      withdrawals,
      trades
    });
  }

  async getBriefing(
    request: CashflowBriefingRequest,
    options?: RequestOptions
  ): Promise<CashflowBriefing> {
    try {
      const raw = await this.post<unknown>(
        AI_BRIEFING_ENDPOINT,
        {
          tenant_id: request.tenantId,
          tenant_user_id: request.tenantUserId,
          tier: request.tier,
          period: request.period,
          locale: request.locale
        },
        options
      );
      const dto = parseResponse(CashflowBriefingDtoSchema, raw, 'ai cashflow briefing');
      return mapBriefingDto(dto, request.tier, request.period);
    } catch (err) {
      if (shouldFallbackToSynthesis(err)) {
        return this.buildLiveBriefing(request, options);
      }
      throw err;
    }
  }

  async sendChat(
    request: CashflowChatRequest,
    options?: RequestOptions
  ): Promise<CashflowChatMessage> {
    try {
      const raw = await this.post<unknown>(
        AI_CHAT_ENDPOINT,
        {
          tenant_id: request.tenantId,
          tenant_user_id: request.tenantUserId,
          tier: request.tier,
          period: request.period,
          locale: request.locale,
          message: request.message,
          branch_id: request.branchId,
          history: request.history.slice(-MAX_CHAT_HISTORY_CONTEXT)
        },
        options
      );
      const dto = parseResponse(CashflowChatReplyDtoSchema, raw, 'ai cashflow chat');
      return mapChatReplyDto(dto);
    } catch (err) {
      if (shouldFallbackToSynthesis(err)) {
        return synthesizeCashflowChatReply({
          briefing: request.briefing,
          message: request.message,
          locale: request.locale,
          nowIso: new Date().toISOString()
        });
      }
      throw err;
    }
  }
}

export const cashflowAgentService = new CashflowAgentService();
