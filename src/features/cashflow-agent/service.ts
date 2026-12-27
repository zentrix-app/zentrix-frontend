import { overviewResponseSchema, type OverviewDto } from '@/features/network/overview-schema';
import type { DownlineTreeDto } from '@/features/network/schema';
import { networkService, resolveDeal } from '@/features/network/service';
import type { NetworkOverview } from '@/features/network/types';
import { buildMemberDirectory, enrichTradesWithMembers } from '@/features/trades/ledger';
import { tradesService } from '@/features/trades/service';
import {
  TradeFetchStatus,
  TradeTypeFilterEnum,
  type TradeListQueryFilters
} from '@/features/trades/types';
import { walletService } from '@/features/wallet-center/service';
import { ApiError, BaseService, type RequestOptions } from '@/lib/services/base.service';
import { parseResponse } from '@/lib/services/parse';
import { PersonaTier } from '@/lib/view-persona';
import { synthesizeCashflowChatReply } from './analyzer';
import type { ReplyTranslator } from './chat-reply-format';
import {
  AI_API_BASE_PATH,
  AI_BRIEFING_ENDPOINT,
  AI_CHAT_ENDPOINT,
  ANALYTICS_OVERVIEW_PATH,
  FALLBACK_HTTP_STATUSES,
  INTEL_TRADES_SAMPLE_LIMIT,
  MAX_CHAT_HISTORY_CONTEXT,
  MS_PER_DAY,
  OVERVIEW_PARSE_CONTEXT,
  PERIOD_DAYS
} from './constants';
import { mapBriefingDto, mapChatReplyDto } from './mappers';
import { CashflowBriefingDtoSchema, CashflowChatReplyDtoSchema } from './schema';
import { synthesizeCashflowBriefing } from './synthesizer';
import type {
  CashflowBriefing,
  CashflowBriefingRequest,
  CashflowChatMessage,
  CashflowChatRequest,
  TradeActivity
} from './types';

function shouldFallbackToSynthesis(err: unknown): boolean {
  if (err instanceof ApiError) {
    return FALLBACK_HTTP_STATUSES.has(err.statusCode);
  }
  return false;
}

export class CashflowAgentService extends BaseService {
  constructor() {
    super(AI_API_BASE_PATH);
  }

  private async fetchOverview(
    tenantId: string,
    tenantUserId: string,
    options?: RequestOptions
  ): Promise<OverviewDto> {
    const raw = await this.get<unknown>(
      `${ANALYTICS_OVERVIEW_PATH}/${tenantId}/${tenantUserId}`,
      options
    );
    const overview = parseResponse(overviewResponseSchema, raw, OVERVIEW_PARSE_CONTEXT);
    if (!overview?.commission) throw new Error(`Empty ${OVERVIEW_PARSE_CONTEXT}`);
    return overview;
  }

  // Any failed source fails the briefing: a missing part would show as a zero
  private async buildLiveBriefing(
    request: CashflowBriefingRequest,
    options?: RequestOptions
  ): Promise<CashflowBriefing> {
    const { tenantId, tenantUserId, tier, period } = request;

    const [tree, networkOverview, r2Deal, overview, balance, withdrawals, tradesResult] =
      await Promise.all([
        tier === PersonaTier.F2
          ? Promise.resolve<DownlineTreeDto | null>(null)
          : networkService.getDownlineTree(tenantId, tenantUserId, options),
        tier === PersonaTier.F0
          ? networkService.getNetworkOverview(tenantId, tenantUserId, options)
          : Promise.resolve<NetworkOverview | null>(null),
        tier === PersonaTier.F1
          ? resolveDeal(networkService.getCurrentR2(tenantId, tenantUserId, options))
          : Promise.resolve(null),
        this.fetchOverview(tenantId, tenantUserId, options),
        walletService.getBalances(tenantId, tenantUserId, options),
        walletService.getWithdrawals(tenantId, tenantUserId, options),
        tradesService.listTrades({ tenantId, tenantUserId }, INTEL_TRADES_SAMPLE_LIMIT, options)
      ]);
    if (tradesResult.status !== TradeFetchStatus.OK) throw new Error('Trades unavailable');

    const { trades } = enrichTradesWithMembers(tradesResult.trades, buildMemberDirectory(tree));

    return synthesizeCashflowBriefing({
      tier,
      period,
      nowIso: new Date().toISOString(),
      tree,
      networkOverview,
      viewerR2Rate: r2Deal?.rate ?? null,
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

  /** How much and how lately the viewer traded; null when that cannot be read. */
  async getTradeActivity(
    { tenantId, tenantUserId, period }: Omit<CashflowBriefingRequest, 'tier' | 'locale'>,
    options?: RequestOptions
  ): Promise<TradeActivity | null> {
    const newest = async (filters: TradeListQueryFilters) => {
      const result = await tradesService.listTrades({ tenantId, tenantUserId }, 1, options, {
        page: 1,
        pageSize: 1,
        type: TradeTypeFilterEnum.TRADE,
        ...filters
      });
      if (result.status !== TradeFetchStatus.OK) return null;
      const [trade] = result.trades;
      if (trade && !trade.closeTime) return null;
      return {
        count: result.pagination?.total_items ?? result.trades.length,
        latestAt: trade ? new Date(trade.closeTime) : null
      };
    };

    const from = new Date(Date.now() - PERIOD_DAYS[period] * MS_PER_DAY).toISOString();
    const inPeriod = await newest({ from });
    if (!inPeriod || inPeriod.latestAt) return inPeriod;
    const ever = await newest({});
    return ever && { count: 0, latestAt: ever.latestAt };
  }

  /** `t` words the answer that replaces an unavailable AI backend. */
  async sendChat(
    request: CashflowChatRequest,
    t: ReplyTranslator,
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
          t,
          nowIso: new Date().toISOString()
        });
      }
      throw err;
    }
  }
}

export const cashflowAgentService = new CashflowAgentService();
