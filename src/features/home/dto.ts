// Raw wallet-svc payloads (decimals arrive as JSON strings)
type Decimal = string | number;

export interface OverviewMetricsDto {
  totalVolume?: Decimal;
  totalVolumeChangePercent?: Decimal;
  actualProfit?: Decimal;
  actualProfitChangePercent?: Decimal;
  accumulatedCommissionF0?: Decimal;
  f1MembersCount?: number;
  f2MembersCount?: number;
  availableBalance?: Decimal;
}

export interface CommissionPointDto {
  date: string;
  weekday: string;
  value: Decimal;
  previousDate: string;
  previousValue: Decimal;
  isToday?: boolean;
}

export interface CommissionSummaryDto {
  total: Decimal;
  currency: string;
  changePct: Decimal;
  today: Decimal;
  avgPerDay: Decimal;
  points: CommissionPointDto[];
  chartMax?: Decimal;
}

export interface TopAgentDto {
  id: string;
  name: string;
  initials: string;
  tone: number;
  r1Rate: Decimal;
  lots: Decimal;
  keepAmount: Decimal;
}

export interface TopTraderDto {
  id: string;
  name: string;
  initials: string;
  tone: number;
  lots: Decimal;
  traderAmount: Decimal;
  keepAmount: Decimal;
  isNew?: boolean;
}

export interface SplitPartDto {
  amount: Decimal;
  pct: Decimal;
  count?: number;
}

export interface CommissionSplitDto {
  total: Decimal;
  currency: string;
  sampleTicket: string;
  r2Rate?: Decimal;
  you: SplitPartDto;
  f1?: SplitPartDto;
  f2?: SplitPartDto;
  traders?: SplitPartDto;
}

export interface ActionItemDto {
  id: string;
  kind: string;
  count?: number;
  keepPct?: Decimal;
  amount?: Decimal;
  currency?: string;
  ticket?: string;
  reason?: string;
  asset?: string;
  confirmations?: number;
  requiredConfirmations?: number;
  code?: string;
  linkedThisMonth?: number;
}

export interface OverviewAnalyticsDto {
  metrics?: OverviewMetricsDto;
  commission?: CommissionSummaryDto;
  topAgents?: TopAgentDto[];
  topTraders?: TopTraderDto[];
  split?: CommissionSplitDto;
  actions?: ActionItemDto[];
}

export interface WalletBalanceDto {
  available_balance?: Decimal;
  pending_balance?: Decimal;
  total_withdrawn?: Decimal;
  currency?: string;
}

export interface TradeListItemDto {
  ticket: string;
  symbol: string;
  lots: Decimal;
  type: string;
  rebateUsd: Decimal;
  status: string;
  closeTime: string;
  tradingAccountNumber: string;
}
