import { ROUTES } from '@/config/routes';
import type { InAppNotification } from '@/features/notifications/types';
import { NotificationKindEnum } from '@/features/notifications/types';

const WITHDRAWAL_STATUS_TOPIC = 'withdrawals-status-updated';
const CONFIRMED_WITHDRAWAL_STATUSES = new Set(['CONFIRMED', 'SUCCESS']);
const DEFAULT_ASSET = 'USDT';
const DEFAULT_ACCOUNT = 'MT5';

const KIND_BY_RAW = new Map<string, NotificationKindEnum>([
  ['commission', NotificationKindEnum.COMMISSION],
  ['rebate', NotificationKindEnum.COMMISSION],
  ['clawback', NotificationKindEnum.CLAWBACK],
  ['withdrawal', NotificationKindEnum.WITHDRAWAL],
  ['network', NotificationKindEnum.NETWORK]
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
  rebateUsd?: number | string;
  lots?: number | string;
  tradingAccountNumber?: string;
  closeTime?: string;
}

const nowIso = (): string => new Date().toISOString();

export function normalizeNotificationKind(raw?: unknown): NotificationKindEnum {
  if (typeof raw !== 'string') return NotificationKindEnum.SYSTEM;
  return KIND_BY_RAW.get(raw.toLowerCase()) ?? NotificationKindEnum.SYSTEM;
}

export function mapPersistedNotification(n: RawNotification): InAppNotification {
  return {
    id: n.id,
    kind: normalizeNotificationKind(n.metadata?.kind),
    title: n.title,
    body: n.message,
    status: n.status === 'READ' ? 'read' : 'unread',
    createdAt: n.created_at || nowIso(),
    href: n.topic === WITHDRAWAL_STATUS_TOPIC ? ROUTES.DASHBOARD.WALLET : undefined
  };
}

export function mapWithdrawal(w: RawWithdrawal): InAppNotification {
  const isConfirmed = CONFIRMED_WITHDRAWAL_STATUSES.has(w.status ?? '');
  const amount = Number(w.amount || 0).toFixed(2);
  const asset = w.asset || DEFAULT_ASSET;
  return {
    id: `wd-${w.id}`,
    kind: NotificationKindEnum.WITHDRAWAL,
    title: isConfirmed
      ? `Rút ${amount} ${asset} thành công`
      : `Lệnh rút ${amount} ${asset} đang xử lý`,
    body: `Mã lệnh: WD-${w.id} · ${isConfirmed ? 'Đã giải ngân on-chain' : 'Đang chờ xử lý'}`,
    status: 'unread',
    createdAt: w.created_at || w.createdAt || nowIso(),
    href: ROUTES.DASHBOARD.WALLET
  };
}

export function mapTrade(t: RawTrade): InAppNotification {
  const rebate = Number(t.rebateUsd || 0);
  return {
    id: `trade-${t.ticket}`,
    kind: NotificationKindEnum.COMMISSION,
    title: `Hoa hồng +${rebate.toFixed(2)} USD`,
    body: `Lệnh #${t.ticket} · ${t.tradingAccountNumber || DEFAULT_ACCOUNT} (${Number(t.lots || 0)} lot)`,
    status: 'unread',
    createdAt: t.closeTime || nowIso(),
    href: `${ROUTES.DASHBOARD.TRADES}/${t.ticket}`
  };
}
