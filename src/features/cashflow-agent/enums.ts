export enum CashflowPeriod {
  SEVEN_DAYS = '7d',
  THIRTY_DAYS = '30d',
  NINETY_DAYS = '90d'
}

export enum CashflowHealthStatus {
  HEALTHY = 'healthy',
  WATCH = 'watch',
  CRITICAL = 'critical'
}

export enum InsightSeverity {
  POSITIVE = 'positive',
  INFO = 'info',
  WARNING = 'warning',
  CRITICAL = 'critical'
}

export enum InsightCategory {
  CONCENTRATION = 'concentration',
  COMMISSION_SPLIT = 'commissionSplit',
  WITHDRAWAL_LIQUIDITY = 'withdrawalLiquidity',
  NEGATIVE_BALANCE = 'negativeBalance',
  PERSONAL_PERFORMANCE = 'personalPerformance',
  IDLE_NETWORK = 'idleNetwork',
  CLAWBACK_EROSION = 'clawbackErosion',
  CHURN_RISK = 'churnRisk'
}

export enum PersonalNoteKind {
  NO_TRADES = 'noTrades',
  IDLE = 'idle',
  UP = 'up',
  DOWN = 'down'
}

export enum ProductInsightKind {
  TREND = 'trend',
  QUALITY = 'quality',
  DEPENDENCY = 'dependency'
}

export enum TrendDirection {
  UP = 'up',
  DOWN = 'down'
}

export enum DealEfficiencyFlag {
  TOP_PERFORMER = 'topPerformer',
  HIGH_RATE_LOW_VOL = 'highRateLowVol',
  NO_DEAL = 'noDeal',
  BALANCED = 'balanced'
}

export enum ChurnSignalType {
  COOLING = 'cooling',
  SILENT = 'silent',
  UNLINKED = 'unlinked'
}

export enum CashflowDataSource {
  AI_BACKEND = 'aiBackend',
  LIVE_SYNTHESIS = 'liveSynthesis'
}

export enum ChatMessageRole {
  USER = 'user',
  ASSISTANT = 'assistant'
}

export enum ChatTone {
  UP = 'up',
  DOWN = 'down',
  WARN = 'warn',
  INFO = 'info',
  PRI = 'pri',
  NEU = 'neu'
}

export enum ChatIntent {
  TOP_CONTRIBUTORS = 'topContributors',
  RISK_AND_ALERTS = 'riskAndAlerts',
  WITHDRAWAL_LIQUIDITY = 'withdrawalLiquidity',
  COMMISSION_EFFICIENCY = 'commissionEfficiency',
  CLAWBACK_AUDIT = 'clawbackAudit',
  BRANCH_DRILLDOWN = 'branchDrilldown',
  SUMMARY = 'summary'
}

export enum CashflowErrorKind {
  DISABLED = 'disabled',
  RATE_LIMITED = 'rateLimited',
  GENERIC = 'generic'
}
