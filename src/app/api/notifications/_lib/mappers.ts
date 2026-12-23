import { ROUTES, tradeDetailHref } from '@/config/routes';
import type { InAppNotification } from '@/features/notifications/types';
import { NotificationKindEnum } from '@/features/notifications/types';
import { formatWithdrawalCode } from '@/features/wallet-center/format';
import { WITHDRAWAL_COPY, WithdrawalStatusEnum } from './withdrawal-copy';

const WITHDRAWAL_STATUS_TOPIC = 'withdrawals-status-updated';
const DEFAULT_ASSET = 'USDT';
const NO_ACCOUNT = '—';
const CLAWBACK_TYPE = 'CLAWBACK';
const TRADE_TYPE = 'TRADE';
// Missing timestamps sort last instead of looking new
const EPOCH_ISO = new Date(0).toISOString();

const KIND_BY_RAW = new Map<string, NotificationKindEnum>([
  ['commission', NotificationKindEnum.COMMISSION],
  ['rebate', NotificationKindEnum.COMMISSION],
  ['clawback', NotificationKindEnum.CLAWBACK],
  ['withdrawal', NotificationKindEnum.WITHDRAWAL],
  ['network', NotificationKindEnum.NETWORK]
]);

// Legacy wallet-svc alias for CONFIRMED
const STATUS_ALIASES = new Map<string, WithdrawalStatusEnum>([
  ['SUCCESS', WithdrawalStatusEnum.CONFIRMED]
]);

export interface RawNotification {
  id: string;
  title: string;
  message: string;
  status?: string;
  created_at?: string;
  topic?: string;
  metadata?: { kind?: unknown };
}

export interface RawWithdrawal {
  id: string;
  status?: string;
  amount?: number | string;
  asset?: string;
  created_at?: string;
  createdAt?: string;
}

export interface RawTrade {
  ticket: number | string;
  type?: string;
  rebateUsd?: number | string;
  lots?: number | string;
  tradingAccountNumber?: string;
  closeTime?: string;
}

const toFixed2 = (value?: number | string): string => (Number(value) || 0).toFixed(2);

export function normalizeNotificationKind(raw?: unknown): NotificationKindEnum {
  if (typeof raw !== 'string') return NotificationKindEnum.SYSTEM;
  return KIND_BY_RAW.get(raw.toLowerCase()) ?? NotificationKindEnum.SYSTEM;
}

function resolveWithdrawalStatus(raw?: string): WithdrawalStatusEnum {
  const status = raw ?? '';
  if (Object.values(WithdrawalStatusEnum).includes(status as WithdrawalStatusEnum)) {
    return status as WithdrawalStatusEnum;
  }
  return STATUS_ALIASES.get(status) ?? WithdrawalStatusEnum.PENDING;
}

export function mapPersistedNotification(n: RawNotification): InAppNotification {
  return {
    id: n.id,
    kind: normalizeNotificationKind(n.metadata?.kind),
    title: n.title,
    body: n.message,
    status: n.status === 'READ' ? 'read' : 'unread',
    createdAt: n.created_at || EPOCH_ISO,
    href: n.topic === WITHDRAWAL_STATUS_TOPIC ? ROUTES.DASHBOARD.WALLET : undefined
  };
}

export function mapWithdrawal(w: RawWithdrawal): InAppNotification {
  const copy = WITHDRAWAL_COPY[resolveWithdrawalStatus(w.status)];
  return {
    id: `wd-${w.id}`,
    kind: NotificationKindEnum.WITHDRAWAL,
    title: copy.title(toFixed2(w.amount), w.asset || DEFAULT_ASSET),
    body: `Mã lệnh: ${formatWithdrawalCode(w.id)} · ${copy.detail}`,
    status: 'unread',
    createdAt: w.created_at || w.createdAt || EPOCH_ISO,
    href: ROUTES.DASHBOARD.WALLET
  };
}

// rebateUsd is the gross rebate for F0, the branch's part for F1 and the own part for F2
const DEFAULT_TRADE_TITLES = { commission: 'Hoa hồng', clawback: 'Sàn thu hồi' };
const TRADE_TITLES_BY_ROLE: ReadonlyMap<string, typeof DEFAULT_TRADE_TITLES> = new Map([
  ['F0', { commission: 'Sàn trả hoa hồng', clawback: 'Sàn thu hồi' }],
  ['F1', { commission: 'Nhánh nhận hoa hồng', clawback: 'Nhánh bị thu hồi' }]
]);

export function mapTrade(t: RawTrade, role?: string): InAppNotification {
  const titles = TRADE_TITLES_BY_ROLE.get(role?.toUpperCase() ?? '') ?? DEFAULT_TRADE_TITLES;
  const rebate = Number(t.rebateUsd) || 0;
  const type = t.type || TRADE_TYPE;
  const clawback = type === CLAWBACK_TYPE;
  const account = t.tradingAccountNumber || NO_ACCOUNT;
  return {
    id: `trade-${type}-${t.ticket}`,
    kind: clawback ? NotificationKindEnum.CLAWBACK : NotificationKindEnum.COMMISSION,
    title: clawback
      ? `${titles.clawback} ${toFixed2(rebate)} USD`
      : `${titles.commission} ${rebate >= 0 ? '+' : ''}${toFixed2(rebate)} USD`,
    body: clawback
      ? `Lệnh #${t.ticket} · ${account}`
      : `Lệnh #${t.ticket} · ${account} (${Number(t.lots) || 0} lot)`,
    status: 'unread',
    createdAt: t.closeTime || EPOCH_ISO,
    href: tradeDetailHref(t.ticket)
  };
}
