import { ROUTES } from '@/config/routes';
import type { InAppNotification } from '@/features/notifications/types';
import { NotificationKindEnum } from '@/features/notifications/types';

// Raw notification-svc / wallet-svc payloads
export interface UserNotificationDto {
  id: string;
  topic?: string;
  title: string;
  message: string;
  metadata?: { kind?: string } | null;
  status?: string;
  created_at?: string;
}

export interface WithdrawalDto {
  id: string;
  amount: string | number;
  network?: string;
  status: string;
  created_at?: string;
}

export interface TradeDto {
  ticket: string;
  lots: string | number;
  type: string;
  rebateUsd: string | number;
  closeTime?: string;
  tradingAccountNumber?: string;
}

export enum WithdrawalStatusEnum {
  PENDING = 'PENDING',
  BROADCAST = 'BROADCAST',
  CONFIRMED = 'CONFIRMED',
  FAILED = 'FAILED',
  NEEDS_REVIEW = 'NEEDS_REVIEW'
}

const WITHDRAWAL_ASSET = 'USDT';
const WITHDRAWAL_TOPIC = 'withdrawals-status-updated';
const CLAWBACK_TYPE = 'CLAWBACK';
// Backend kind aliases (case-insensitive); unknown kinds fall back to SYSTEM
const KIND_ALIASES = new Map<string, NotificationKindEnum>([
  ...Object.values(NotificationKindEnum).map((k) => [k, k] as const),
  ['rebate', NotificationKindEnum.COMMISSION]
]);

interface WithdrawalCopy {
  title: (amount: string) => string;
  detail: string;
}

// FAILED means the amount went back to Available (user-spec §6)
const WITHDRAWAL_COPY: Record<WithdrawalStatusEnum, WithdrawalCopy> = {
  [WithdrawalStatusEnum.PENDING]: {
    title: (a) => `Lệnh rút ${a} ${WITHDRAWAL_ASSET} đang xử lý`,
    detail: 'Đang chờ xử lý'
  },
  [WithdrawalStatusEnum.BROADCAST]: {
    title: (a) => `Lệnh rút ${a} ${WITHDRAWAL_ASSET} đang xử lý`,
    detail: 'Đã gửi lên chain, chờ đủ xác nhận'
  },
  [WithdrawalStatusEnum.CONFIRMED]: {
    title: (a) => `Rút ${a} ${WITHDRAWAL_ASSET} thành công`,
    detail: 'Đã giải ngân on-chain'
  },
  [WithdrawalStatusEnum.FAILED]: {
    title: (a) => `Lệnh rút ${a} ${WITHDRAWAL_ASSET} thất bại`,
    detail: 'Tiền đã hoàn lại vào số dư khả dụng'
  },
  [WithdrawalStatusEnum.NEEDS_REVIEW]: {
    title: (a) => `Lệnh rút ${a} ${WITHDRAWAL_ASSET} đang được kiểm tra`,
    detail: 'Chưa rõ kết quả, Admin đang kiểm tra thủ công'
  }
};

const toFixed2 = (value: string | number) => (Number(value) || 0).toFixed(2);

export function mapUserNotification(n: UserNotificationDto): InAppNotification {
  const kind = n.metadata?.kind;
  return {
    id: n.id,
    kind:
      (typeof kind === 'string' && KIND_ALIASES.get(kind.toLowerCase())) ||
      NotificationKindEnum.SYSTEM,
    title: n.title,
    body: n.message,
    status: n.status === 'READ' ? 'read' : 'unread',
    createdAt: n.created_at || new Date(0).toISOString(),
    href: n.topic === WITHDRAWAL_TOPIC ? ROUTES.DASHBOARD.WALLET : undefined
  };
}

export function mapWithdrawal(w: WithdrawalDto): InAppNotification {
  const copy =
    WITHDRAWAL_COPY[w.status as WithdrawalStatusEnum] ??
    WITHDRAWAL_COPY[WithdrawalStatusEnum.PENDING];
  return {
    id: `wd-${w.id}`,
    kind: NotificationKindEnum.WITHDRAWAL,
    title: copy.title(toFixed2(w.amount)),
    body: `Mã lệnh: WD-${w.id} · ${copy.detail}`,
    status: 'unread',
    createdAt: w.created_at || new Date(0).toISOString(),
    href: ROUTES.DASHBOARD.WALLET
  };
}

export function mapTrade(t: TradeDto): InAppNotification {
  const rebate = Number(t.rebateUsd) || 0;
  const clawback = t.type === CLAWBACK_TYPE;
  const account = t.tradingAccountNumber || '—';
  return {
    id: `trade-${t.type}-${t.ticket}`,
    kind: clawback ? NotificationKindEnum.CLAWBACK : NotificationKindEnum.COMMISSION,
    title: clawback
      ? `Sàn thu hồi ${toFixed2(rebate)} USD`
      : `Hoa hồng ${rebate >= 0 ? '+' : ''}${toFixed2(rebate)} USD`,
    body: clawback
      ? `Lệnh #${t.ticket} · ${account}`
      : `Lệnh #${t.ticket} · ${account} (${Number(t.lots) || 0} lot)`,
    status: 'unread',
    createdAt: t.closeTime || new Date(0).toISOString(),
    href: `${ROUTES.DASHBOARD.TRADES}/${t.ticket}`
  };
}

// Accepts the backend envelope ({status_code, data}) or a bare array
export function listFromEnvelope<T>(json: unknown): T[] {
  if (Array.isArray(json)) return json as T[];
  const data = (json as { data?: unknown } | null)?.data;
  return Array.isArray(data) ? (data as T[]) : [];
}
