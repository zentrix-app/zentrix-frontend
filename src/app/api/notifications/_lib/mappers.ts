import { ROUTES, tradeDetailHref } from '@/config/routes';
import { parseNoticeKind, resolveNotice } from '@/features/notifications/notices';
import { NotificationStatus, type InAppNotification } from '@/features/notifications/types';
import { NoticeKind, NotificationKind } from '@/features/notifications/types';
import { formatWithdrawalCode } from '@/features/wallet-center/format';
import { isCanceledByMember } from '@/features/wallet-center/withdraw-errors';
import { CANCELED_COPY, WITHDRAWAL_COPY, WithdrawalStatusEnum } from './withdrawal-copy';

const WITHDRAWAL_STATUS_TOPIC = 'withdrawals-status-updated';
const DEFAULT_ASSET = 'USDT';
const NO_ACCOUNT = '—';
export const CLAWBACK_TYPE = 'CLAWBACK';
const TRADE_TYPE = 'TRADE';
// Missing timestamps sort last instead of looking new
const EPOCH_ISO = new Date(0).toISOString();

const KIND_BY_RAW = new Map<string, NotificationKind>([
  ['commission', NotificationKind.COMMISSION],
  ['rebate', NotificationKind.COMMISSION],
  ['clawback', NotificationKind.CLAWBACK],
  ['withdrawal', NotificationKind.WITHDRAWAL],
  ['network', NotificationKind.NETWORK]
]);

// Legacy wallet-svc alias for CONFIRMED
const STATUS_ALIASES = new Map<string, WithdrawalStatusEnum>([
  ['SUCCESS', WithdrawalStatusEnum.CONFIRMED]
]);

// Picks the icon; the text stays the one of the withdrawal
const RESULT_NOTICE: ReadonlyMap<WithdrawalStatusEnum, NoticeKind> = new Map([
  [WithdrawalStatusEnum.CONFIRMED, NoticeKind.PAYOUT_RECEIPT],
  [WithdrawalStatusEnum.FAILED, NoticeKind.WITHDRAWAL_FAILED]
]);

export interface RawNotification {
  id: string;
  title: string;
  message: string;
  status?: string;
  created_at?: string;
  topic?: string;
  metadata?: { kind?: unknown; ref?: unknown };
}

export interface RawWithdrawal {
  id: string;
  status?: string;
  amount?: number | string;
  asset?: string;
  created_at?: string;
  createdAt?: string;
  // wallet-svc sends this one
  requested_at?: string;
  failure_reason?: string;
}

export interface RawTrade {
  ticket: number | string;
  type?: string;
  rebateUsd?: number | string;
  lots?: number | string;
  tradingAccountNumber?: string;
  closeTime?: string;
  // The viewer's own share
  mine?: { amount?: number | string; state?: string } | null;
}

const toFixed2 = (value?: number | string): string => (Number(value) || 0).toFixed(2);

export function normalizeNotificationKind(raw?: unknown): NotificationKind {
  if (typeof raw !== 'string') return NotificationKind.SYSTEM;
  return KIND_BY_RAW.get(raw.toLowerCase()) ?? NotificationKind.SYSTEM;
}

function resolveWithdrawalStatus(raw?: string): WithdrawalStatusEnum {
  const status = raw ?? '';
  if (Object.values(WithdrawalStatusEnum).includes(status as WithdrawalStatusEnum)) {
    return status as WithdrawalStatusEnum;
  }
  return STATUS_ALIASES.get(status) ?? WithdrawalStatusEnum.PENDING;
}

// Links and filters come from the notice kind; its text is shown as the backend wrote it
function targetOf(n: RawNotification, role?: string) {
  const notice = parseNoticeKind(n.metadata?.kind);
  if (notice) {
    const ref = typeof n.metadata?.ref === 'string' ? n.metadata.ref : '';
    return { notice, ...resolveNotice(notice, ref, role) };
  }
  return {
    kind: normalizeNotificationKind(n.metadata?.kind),
    href: n.topic === WITHDRAWAL_STATUS_TOPIC ? ROUTES.DASHBOARD.WALLET : undefined
  };
}

export function mapPersistedNotification(n: RawNotification, role?: string): InAppNotification {
  return {
    id: n.id,
    title: n.title,
    body: n.message,
    status: n.status === 'READ' ? NotificationStatus.READ : NotificationStatus.UNREAD,
    createdAt: n.created_at || EPOCH_ISO,
    ...targetOf(n, role)
  };
}

export function mapWithdrawal(w: RawWithdrawal): InAppNotification {
  const status = resolveWithdrawalStatus(w.status);
  const canceled = isCanceledByMember(w.failure_reason);
  const notice = canceled ? undefined : RESULT_NOTICE.get(status);
  const copy = canceled ? CANCELED_COPY : WITHDRAWAL_COPY[status];
  return {
    // A new status is news again, so it must not inherit the read state
    id: `wd-${w.id}-${status}`,
    kind: NotificationKind.WITHDRAWAL,
    title: copy.title(toFixed2(w.amount), w.asset || DEFAULT_ASSET),
    body: `Mã lệnh: ${formatWithdrawalCode(w.id)} · ${copy.detail}`,
    status: NotificationStatus.UNREAD,
    ...(notice ? { notice } : {}),
    createdAt: w.requested_at || w.created_at || w.createdAt || EPOCH_ISO,
    href: ROUTES.DASHBOARD.WALLET
  };
}

const OWN_TRADE_TITLE = 'Hoa hồng của bạn';
// Without `mine` (older backend) rebateUsd is the rebate to share for F0, the branch's part for F1
const DEFAULT_TRADE_TITLE = 'Hoa hồng';
const TRADE_TITLE_BY_ROLE: ReadonlyMap<string, string> = new Map([
  ['F0', 'Hoa hồng để chia'],
  ['F1', 'Nhánh nhận hoa hồng']
]);
const SHARE_STATE_COPY: ReadonlyMap<string, string> = new Map([
  ['held', 'Chờ đối soát'],
  ['released', 'Đã vào ví'],
  ['recalled', 'Đã thu hồi']
]);

export function mapTrade(t: RawTrade, role?: string): InAppNotification {
  const title = t.mine
    ? OWN_TRADE_TITLE
    : (TRADE_TITLE_BY_ROLE.get(role?.toUpperCase() ?? '') ?? DEFAULT_TRADE_TITLE);
  const amount = Number(t.mine?.amount ?? t.rebateUsd) || 0;
  const state = SHARE_STATE_COPY.get(t.mine?.state ?? '');
  return {
    id: ['trade', t.type || TRADE_TYPE, t.ticket, t.mine?.state].filter(Boolean).join('-'),
    kind: NotificationKind.COMMISSION,
    title: `${title} ${amount >= 0 ? '+' : ''}${toFixed2(amount)} USD`,
    body: `Lệnh #${t.ticket} · ${t.tradingAccountNumber || NO_ACCOUNT} (${Number(t.lots) || 0} lot)${state ? ` · ${state}` : ''}`,
    status: NotificationStatus.UNREAD,
    createdAt: t.closeTime || EPOCH_ISO,
    href: tradeDetailHref(t.ticket)
  };
}
