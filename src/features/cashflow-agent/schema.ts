import { z } from 'zod';
import { withAllTime } from '@/features/trades/links';
import {
  CashflowHealthStatus,
  CashflowPeriod,
  ChatTone,
  ChurnSignalType,
  DealEfficiencyFlag,
  InsightSeverity,
  ProductInsightKind,
  TrendDirection
} from './enums';

export const UNLINKED_SIGNAL = 'unlinked';

const numLike = z
  .union([z.number(), z.string()])
  .transform((value) => {
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : 0;
  })
  .catch(0);

const nullableNumLike = z
  .union([z.number(), z.string()])
  .nullish()
  .transform((value) => {
    if (value === null || value === undefined) return null;
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : null;
  });

const hrefSchema = z.string().transform(withAllTime);

const toneSchema = z.nativeEnum(ChatTone).catch(ChatTone.NEU);

export const PlaybookItemDtoSchema = z.object({
  id: z.string(),
  severity: z.nativeEnum(InsightSeverity).catch(InsightSeverity.INFO),
  title: z.string(),
  summary: z.string(),
  href: hrefSchema.nullish(),
  branch_id: z.string().nullish()
});

export const DownlineCashflowNodeDtoSchema = z.object({
  id: z.string(),
  name: z.string(),
  role: z.string().default('F1'),
  volume_lots: numLike,
  commission_usd: numLike,
  viewer_commission_usd: nullableNumLike,
  clawback_usd: numLike.default(0),
  share_percent: numLike,
  r1_rate: nullableNumLike,
  r2_rate: nullableNumLike,
  efficiency_flag: z.nativeEnum(DealEfficiencyFlag).catch(DealEfficiencyFlag.BALANCED),
  health: z.nativeEnum(CashflowHealthStatus).catch(CashflowHealthStatus.HEALTHY)
});

export const ProductAnalysisDtoSchema = z.object({
  min_trades: numLike,
  comparable: z.boolean(),
  products: z.array(
    z.object({
      symbol: z.string(),
      trades: numLike,
      lots: numLike,
      net_usd: numLike,
      net_per_lot_usd: nullableNumLike,
      change_percent: nullableNumLike,
      enough_data: z.boolean(),
      href: hrefSchema
    })
  ),
  insights: z.array(
    z.object({
      id: z.string(),
      kind: z.nativeEnum(ProductInsightKind),
      direction: z.nativeEnum(TrendDirection).optional(),
      severity: z.nativeEnum(InsightSeverity).catch(InsightSeverity.INFO),
      symbol: z.string(),
      title: z.string(),
      summary: z.string(),
      recommendation: z.string(),
      impact_usd: numLike,
      percent: nullableNumLike,
      href: hrefSchema
    })
  )
});

export const CashflowBriefingDtoSchema = z.object({
  generated_at: z.string().optional(),
  period: z.nativeEnum(CashflowPeriod).optional(),
  viewer_r2_rate: nullableNumLike,
  summary: z.object({
    total_commission: numLike,
    clawback_loss: numLike.default(0),
    available_balance: numLike,
    held_balance: numLike.default(0),
    pending_payout: numLike,
    withdrawn_total: numLike,
    projected_30d_usd: numLike.default(0),
    momentum_pct: nullableNumLike,
    active_branches_count: numLike,
    currency: z.string().default('USD')
  }),
  playbook: z.array(PlaybookItemDtoSchema).default([]),
  branches: z.array(DownlineCashflowNodeDtoSchema).default([]),
  clawback: z
    .object({
      total_loss_usd: numLike,
      gross_usd: numLike,
      rate_percent: numLike,
      affected_trades_count: numLike,
      by_symbol: z
        .array(
          z.object({
            symbol: z.string(),
            clawback_usd: numLike,
            gross_usd: numLike,
            erosion_percent: numLike,
            clawback_count: numLike,
            href: hrefSchema.default('')
          })
        )
        .default([]),
      offenders: z
        .array(
          z.object({
            id: z.string(),
            name: z.string(),
            clawback_usd: numLike,
            clawback_count: numLike,
            href: hrefSchema.default('')
          })
        )
        .default([])
    })
    .optional(),
  churn_signals: z
    .array(
      z.object({
        id: z.string(),
        name: z.string(),
        // Traders without a branch are an action of the playbook, not somebody who trades less
        type: z
          .union([z.nativeEnum(ChurnSignalType), z.literal(UNLINKED_SIGNAL)])
          .catch(ChurnSignalType.COOLING),
        recent_7d_usd: numLike,
        prior_7d_usd: numLike,
        drop_percent: nullableNumLike,
        at_risk_usd: numLike,
        href: hrefSchema.default('')
      })
    )
    .default([]),
  symbol_mix: z
    .array(
      z.object({
        symbol: z.string(),
        lots: numLike,
        net_rebate_usd: numLike,
        clawback_usd: numLike,
        trades_count: numLike,
        href: hrefSchema.default('')
      })
    )
    .default([]),
  // Missing on older backends, null for traders
  product_analysis: ProductAnalysisDtoSchema.nullish(),
  suggested_prompts: z
    .array(
      z.object({
        id: z.string(),
        label: z.string(),
        prompt: z.string()
      })
    )
    .default([])
});

export const CashflowChatReplyDtoSchema = z.object({
  id: z.string().optional(),
  content: z.string(),
  created_at: z.string().optional(),
  highlights: z
    .array(
      z.object({
        label: z.string(),
        value: z.string(),
        tone: toneSchema.optional()
      })
    )
    .optional(),
  table: z
    .object({
      title: z.string(),
      columns: z.array(z.string()),
      rows: z.array(
        z.object({
          cells: z.array(z.string()),
          tone: toneSchema.optional()
        })
      )
    })
    .optional(),
  follow_ups: z.array(z.string()).optional()
});

export type ProductAnalysisDto = z.output<typeof ProductAnalysisDtoSchema>;
export type CashflowBriefingDto = z.output<typeof CashflowBriefingDtoSchema>;
export type CashflowChatReplyDto = z.output<typeof CashflowChatReplyDtoSchema>;
