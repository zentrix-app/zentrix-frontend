import type { PersonaTier } from '@/lib/view-persona';
import type {
  CashflowDataSource,
  CashflowHealthStatus,
  CashflowPeriod,
  ChatMessageRole,
  ChatTone,
  ChurnSignalType,
  DealEfficiencyFlag,
  InsightCategory,
  InsightSeverity,
  ProductInsightKind,
  TrendDirection
} from './enums';

export interface CashflowSummaryMetrics {
  // The viewer's own commission; live synthesis only knows the last `commissionDays` days
  totalCommission: number;
  commissionDays?: number;
  grossCommission: number;
  clawbackLoss: number;
  clawbackRatePercent: number;
  totalVolumeLots: number;
  availableBalance: number;
  // Commission waiting for the broker's payment; not withdrawable and not part of netCashflow
  heldBalance: number;
  pendingPayout: number;
  withdrawnTotal: number;
  netCashflow: number;
  dailyRunRateUsd: number;
  projected30dUsd: number;
  momentumPct: number | null;
  activeBranchesCount: number;
  unlinkedCount: number;
  currency: string;
}

export interface ActionPlaybookItem {
  id: string;
  severity: InsightSeverity;
  category: InsightCategory;
  titleKey: string;
  summaryKey: string;
  params: Record<string, string | number>;
  customTitle?: string;
  customSummary?: string;
  impactUsd?: number;
  metricValue?: string;
  href?: string;
  actionLabelKey?: string;
  branchId?: string;
  branchName?: string;
}

export interface DownlineCashflowNode {
  id: string;
  name: string;
  role: string;
  volumeLots: number;
  // What the downline received
  commissionUsd: number;
  // What the viewer kept from the same trades; null when the backend does not tell
  viewerUsd: number | null;
  clawbackUsd: number;
  sharePercent: number;
  r1Rate: number | null;
  r2Rate: number | null;
  spreadMarginPct: number | null;
  efficiencyFlag: DealEfficiencyFlag;
  health: CashflowHealthStatus;
}

export interface SymbolClawbackItem {
  symbol: string;
  clawbackUsd: number;
  grossUsd: number;
  erosionPercent: number;
  clawbackCount: number;
  href: string;
}

export interface ClawbackOffenderItem {
  id: string;
  name: string;
  branchName?: string;
  clawbackUsd: number;
  // Same basis as clawbackUsd; set only by live synthesis
  grossUsd?: number;
  clawbackCount: number;
  href: string;
}

export interface ClawbackAnalysis {
  totalLossUsd: number;
  grossUsd: number;
  ratePercent: number;
  affectedTradesCount: number;
  bySymbol: SymbolClawbackItem[];
  offenders: ClawbackOffenderItem[];
}

export interface ChurnSignalItem {
  id: string;
  name: string;
  type: ChurnSignalType;
  recent7dUsd: number;
  prior7dUsd: number;
  dropPercent: number | null;
  atRiskUsd: number;
  href: string;
}

export interface SymbolMixItem {
  symbol: string;
  lots: number;
  netRebateUsd: number;
  clawbackUsd: number;
  sharePercent: number;
  tradesCount: number;
  href: string;
}

export interface ProductMetric {
  symbol: string;
  trades: number;
  lots: number;
  // The member's own commission after clawbacks
  netUsd: number;
  netPerLotUsd: number | null;
  // Null when there is no comparable previous period, or too few trades
  changePercent: number | null;
  enoughData: boolean;
  href: string;
}

export interface ProductInsight {
  id: string;
  kind: ProductInsightKind;
  direction?: TrendDirection;
  severity: InsightSeverity;
  symbol: string;
  // Already worded by the backend in the requested language
  title: string;
  summary: string;
  recommendation: string;
  // Always positive; `direction` tells a loss from a gain
  impactUsd: number;
  percent: number | null;
  href: string;
}

export interface ProductAnalysis {
  minTrades: number;
  comparable: boolean;
  products: ProductMetric[];
  insights: ProductInsight[];
}

export interface CashflowPromptPreset {
  id: string;
  labelKey: string;
  promptKey: string;
  customLabel?: string;
  customPrompt?: string;
}

export interface CashflowBriefing {
  generatedAt: string;
  period: CashflowPeriod;
  tier: PersonaTier;
  source: CashflowDataSource;
  healthScore: number;
  healthStatus: CashflowHealthStatus;
  summary: CashflowSummaryMetrics;
  playbook: ActionPlaybookItem[];
  branches: DownlineCashflowNode[];
  clawback: ClawbackAnalysis;
  churnSignals: ChurnSignalItem[];
  symbolMix: SymbolMixItem[];
  // Null for traders, and when the AI backend did not answer: a 100-trade sample is too thin
  productAnalysis: ProductAnalysis | null;
  viewerR2Rate: number | null;
  suggestedPrompts: CashflowPromptPreset[];
}

export interface TradeActivity {
  // Trades closed in the period
  count: number;
  // The newest trade of all time; null when there has never been one
  latestAt: Date | null;
}

export interface ChatHighlight {
  label: string;
  value: string;
  tone: ChatTone;
}

export interface ChatTableRow {
  cells: string[];
  tone?: ChatTone;
}

export interface ChatTable {
  title: string;
  columns: string[];
  rows: ChatTableRow[];
}

export interface CashflowChatMessage {
  id: string;
  role: ChatMessageRole;
  content: string;
  createdAt: string;
  source?: CashflowDataSource;
  highlights?: ChatHighlight[];
  table?: ChatTable;
  followUps?: string[];
}

export interface CashflowBriefingRequest {
  tenantId: string;
  tenantUserId: string;
  tier: PersonaTier;
  period: CashflowPeriod;
  locale: string;
}

export interface CashflowChatRequest {
  tenantId: string;
  tenantUserId: string;
  tier: PersonaTier;
  period: CashflowPeriod;
  locale: string;
  message: string;
  branchId?: string;
  briefing: CashflowBriefing;
  history: Array<{ role: ChatMessageRole; content: string }>;
}
