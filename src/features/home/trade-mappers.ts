import { BackendTradeTypeEnum, DEFAULT_CURRENCY, HOME_PAYOUT_NETWORK } from './constants';
import { RecentTradeStatusEnum } from './enums';
import { selectMetrics, toNumber } from './mappers';
import type { BalancesDto, OverviewDto, TradeItemDto } from './schema';
import type { NegativeBalance, RecentTrade, WalletSummary } from './types';

const pad = (n: number) => String(n).padStart(2, '0');

const isClawback = (t: TradeItemDto) => t.type === BackendTradeTypeEnum.CLAWBACK;

// Balance endpoint wins; overview metrics only fill gaps
export function mapWallet(dto: OverviewDto | null, balance: BalancesDto): WalletSummary {
  const metrics = dto ? selectMetrics(dto) : undefined;
  return {
    balance: toNumber(balance?.available_balance ?? metrics?.availableBalance),
    currency: balance?.currency || DEFAULT_CURRENCY,
    network: HOME_PAYOUT_NETWORK,
    processing: toNumber(balance?.pending_balance),
    withdrawnTotal: toNumber(balance?.total_withdrawn ?? metrics?.totalWithdrawn)
  };
}

function formatCloseTime(iso: string | undefined): string {
  const d = new Date(iso ?? '');
  if (Number.isNaN(d.getTime())) return '';
  return `${pad(d.getDate())}/${pad(d.getMonth() + 1)} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function mapRecentTrades(items: TradeItemDto[] | null): RecentTrade[] {
  return (items ?? []).map((t) => {
    const clawback = isClawback(t);
    const ticket = t.ticket ?? '';
    return {
      id: `${t.type}-${ticket}`,
      ticket,
      account: t.tradingAccountNumber ?? '',
      symbol: clawback ? undefined : t.symbol,
      lots: clawback ? undefined : toNumber(t.lots),
      closedAt: formatCloseTime(t.closeTime),
      rebate: toNumber(t.rebateUsd),
      status: clawback ? RecentTradeStatusEnum.CLAWBACK : RecentTradeStatusEnum.RECEIVED,
      detailTicket: ticket || undefined
    };
  });
}

// Negative balance comes only from clawbacks (user-spec §4.5)
export function deriveNegativeBalance(
  wallet: WalletSummary,
  trades: TradeItemDto[] | null
): NegativeBalance | null {
  if (wallet.balance >= 0) return null;
  const latestClawback = (trades ?? []).find(isClawback);
  return { amount: wallet.balance, currency: wallet.currency, ticket: latestClawback?.ticket };
}

export function sumLotsInMonth(items: TradeItemDto[] | null, now: Date = new Date()): number {
  return (items ?? [])
    .filter((t) => {
      if (isClawback(t)) return false;
      const d = new Date(t.closeTime ?? '');
      return d.getFullYear() === now.getFullYear() && d.getMonth() === now.getMonth();
    })
    .reduce((sum, t) => sum + toNumber(t.lots), 0);
}
