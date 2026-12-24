export enum Weekday {
  MON = 'mon',
  TUE = 'tue',
  WED = 'wed',
  THU = 'thu',
  FRI = 'fri',
  SAT = 'sat',
  SUN = 'sun'
}

export enum HomePeriodEnum {
  WEEK = 'week',
  MONTH = 'month',
  YEAR = 'year'
}
export type HomePeriod = HomePeriodEnum | 'week' | 'month' | 'year';
export const HomePeriod = HomePeriodEnum;

export enum TradingPlatformEnum {
  MT4 = 'MT4',
  MT5 = 'MT5'
}
export type TradingPlatform = TradingPlatformEnum | 'MT4' | 'MT5';
export const TradingPlatform = TradingPlatformEnum;

export enum TradingAccountStatus {
  ACTIVE = 'active',
  ARCHIVED = 'archived'
}

export enum RecentTradeStatusEnum {
  RECEIVED = 'received',
  CLAWBACK = 'clawback',
  PARTIAL_CLAWBACK = 'partialClawback',
  PENDING = 'pending',
  FAILED = 'failed'
}
export type RecentTradeStatus = `${RecentTradeStatusEnum}`;
export const RecentTradeStatus = RecentTradeStatusEnum;

/** Action kinds the backend may send that the UI knows how to render. */
export enum ActionKind {
  UNLINKED = 'unlinked',
  IDLE_TRADERS = 'idleTraders',
  INVITE = 'invite',
  CLAWBACK = 'clawback',
  WITHDRAWAL = 'withdrawal'
}
