import { CashflowPeriod } from './enums';
import type { CashflowPromptPreset } from './types';

export const AI_API_BASE_PATH = '/api/ai';
export const AI_BRIEFING_ENDPOINT = '/cashflow/briefing';
export const AI_CHAT_ENDPOINT = '/cashflow/chat';

export const ANALYTICS_OVERVIEW_PATH = '/api/analytics/overview';
export const OVERVIEW_PARSE_CONTEXT = 'cashflow overview';
export const DEFAULT_CURRENCY = 'USD';
export const DEFAULT_LOCALE = 'vi';
export const INTEL_TRADES_SAMPLE_LIMIT = 100;

export const PERIOD_OPTIONS: readonly CashflowPeriod[] = [
  CashflowPeriod.SEVEN_DAYS,
  CashflowPeriod.THIRTY_DAYS,
  CashflowPeriod.NINETY_DAYS
];

export const PERIOD_DAYS: Readonly<Record<CashflowPeriod, number>> = {
  [CashflowPeriod.SEVEN_DAYS]: 7,
  [CashflowPeriod.THIRTY_DAYS]: 30,
  [CashflowPeriod.NINETY_DAYS]: 90
};

// Without a trade for this long, a trader is told that rebates stopped growing
export const IDLE_TRADER_DAYS = 7;
// Smaller week-on-week changes are ordinary for one trader
export const NOTABLE_CHANGE_PERCENT = 20;

export const FALLBACK_HTTP_STATUSES: ReadonlySet<number> = new Set([404, 405, 501, 502, 503]);

export const CONCENTRATION_WARN_PERCENT = 65;
export const CLAWBACK_WARN_PERCENT = 10;
export const CLAWBACK_CRITICAL_PERCENT = 20;
export const CHURN_DROP_WARN_PERCENT = 40;
export const HIGH_RATE_THRESHOLD_PERCENT = 65;
export const LOW_VOLUME_LOTS_THRESHOLD = 10;
export const TOP_PERFORMER_SHARE_PERCENT = 30;
export const TOP_PERFORMER_LOTS = 50;
// Share of the member's money that waits for a payout
export const PENDING_LOCK_WARN_PERCENT = 50;
export const SIMULATOR_DEFAULT_R1 = 60;
export const SIMULATOR_DEFAULT_R2 = 30;
export const SIMULATOR_MIN_RATE = 5;
export const SIMULATOR_MAX_RATE = 95;
export const SIMULATOR_STEP_RATE = 1;

export const HEALTHY_SCORE_BASELINE = 86;
export const SCORE_PENALTY_NEGATIVE_BALANCE = 35;
export const SCORE_PENALTY_CLAWBACK_HIGH = 18;
export const SCORE_PENALTY_CONCENTRATION = 10;
export const SCORE_PENALTY_CHURN = 12;
export const SCORE_PENALTY_IDLE = 8;
export const SCORE_PENALTY_PENDING_LOCK = 6;
export const MIN_HEALTH_SCORE = 15;
export const MAX_HEALTH_SCORE = 100;
export const HEALTH_WATCH_THRESHOLD = 75;
export const HEALTH_CRITICAL_THRESHOLD = 45;

export const PLAYBOOK_LIMIT = 4;
export const TOP_BRANCHES_LIMIT = 10;
export const TOP_REPLY_BRANCHES_LIMIT = 5;
export const TOP_SYMBOLS_LIMIT = 6;
export const TOP_CHURN_SIGNALS_LIMIT = 6;
export const TOP_OFFENDERS_LIMIT = 5;
export const MAX_CHAT_HISTORY_CONTEXT = 8;
export const DAYS_IN_WEEK = 7;
export const DAYS_IN_MONTH = 30;
export const MS_PER_DAY = 86_400_000;

export const DOWNLINE_PROMPT_PRESETS: readonly CashflowPromptPreset[] = [
  {
    id: 'clawback-audit',
    labelKey: 'prompts.clawbackLabel',
    promptKey: 'prompts.clawbackText'
  },
  {
    id: 'top-branches',
    labelKey: 'prompts.topBranchesLabel',
    promptKey: 'prompts.topBranchesText'
  },
  {
    id: 'risk-anomalies',
    labelKey: 'prompts.riskLabel',
    promptKey: 'prompts.riskText'
  },
  {
    id: 'liquidity-check',
    labelKey: 'prompts.liquidityLabel',
    promptKey: 'prompts.liquidityText'
  }
];

export const PERSONAL_PROMPT_PRESETS: readonly CashflowPromptPreset[] = [
  {
    id: 'personal-summary',
    labelKey: 'prompts.personalSummaryLabel',
    promptKey: 'prompts.personalSummaryText'
  },
  {
    id: 'clawback-audit',
    labelKey: 'prompts.clawbackLabel',
    promptKey: 'prompts.clawbackText'
  },
  {
    id: 'liquidity-check',
    labelKey: 'prompts.liquidityLabel',
    promptKey: 'prompts.liquidityText'
  }
];

// A branch is critical once clawbacks reach this part of its trades' rebates
export const BRANCH_CLAWBACK_CRITICAL_RATIO = 0.2;
