import { ROUTES, supportTicketHref, tradeDetailHref } from '@/config/routes';
import { PersonaTier } from '@/lib/view-persona';
import { NoticeKind, NotificationKind } from './types';

const { DASHBOARD } = ROUTES;
const LEDGER_HREF = `${DASHBOARD.WALLET}#ledger`;

interface NoticeTarget {
  // Decides the filter the notice belongs to
  kind: NotificationKind;
  // `ref` is a trade ticket, withdrawal id or support ticket id; empty when the notice has none
  href?: (ref: string) => string;
}

const toWallet = () => DASHBOARD.WALLET;
const toLedger = () => LEDGER_HREF;

const NOTICE_TARGETS: Record<NoticeKind, NoticeTarget> = {
  [NoticeKind.COMMISSION_RELEASED]: { kind: NotificationKind.COMMISSION, href: toLedger },
  [NoticeKind.BALANCE_ADJUSTED]: { kind: NotificationKind.COMMISSION, href: toLedger },
  [NoticeKind.CLAWBACK]: {
    kind: NotificationKind.CLAWBACK,
    href: (ref) => (ref ? tradeDetailHref(ref) : LEDGER_HREF)
  },
  [NoticeKind.RATE_CHANGED]: {
    kind: NotificationKind.COMMISSION,
    href: () => DASHBOARD.TRADES
  },
  [NoticeKind.MEMBER_LINKED]: { kind: NotificationKind.NETWORK, href: () => DASHBOARD.NETWORK },
  [NoticeKind.BRANCH_MOVED]: { kind: NotificationKind.NETWORK, href: () => DASHBOARD.NETWORK },
  [NoticeKind.WITHDRAWAL_REJECTED]: { kind: NotificationKind.WITHDRAWAL, href: toWallet },
  [NoticeKind.WITHDRAWAL_FAILED]: { kind: NotificationKind.WITHDRAWAL, href: toWallet },
  [NoticeKind.WITHDRAWAL_QUEUED]: { kind: NotificationKind.WITHDRAWAL, href: toWallet },
  [NoticeKind.PAYOUT_RECEIPT]: { kind: NotificationKind.WITHDRAWAL, href: toWallet },
  [NoticeKind.WALLET_FROZEN]: { kind: NotificationKind.ACCOUNT, href: toWallet },
  [NoticeKind.WALLET_UNFROZEN]: { kind: NotificationKind.ACCOUNT, href: toWallet },
  [NoticeKind.PAYOUT_WALLET_CHANGED]: {
    kind: NotificationKind.ACCOUNT,
    href: () => `${DASHBOARD.WALLET}#payout-wallets`
  },
  [NoticeKind.CONTACT_EMAIL_CHANGED]: { kind: NotificationKind.ACCOUNT },
  [NoticeKind.MEMBER_SUSPENDED]: { kind: NotificationKind.ACCOUNT },
  [NoticeKind.MEMBER_REACTIVATED]: { kind: NotificationKind.ACCOUNT },
  [NoticeKind.KYC_REVIEWED]: { kind: NotificationKind.ACCOUNT, href: () => DASHBOARD.KYC },
  [NoticeKind.SUPPORT_REPLY]: {
    kind: NotificationKind.SUPPORT,
    href: (ref) => (ref ? supportTicketHref(ref) : DASHBOARD.SUPPORT)
  }
};

const NOTICE_KINDS: ReadonlySet<string> = new Set(Object.values(NoticeKind));

export function parseNoticeKind(raw: unknown): NoticeKind | undefined {
  return typeof raw === 'string' && NOTICE_KINDS.has(raw) ? (raw as NoticeKind) : undefined;
}

/** Filter and page of a notice; traders have neither a network filter nor a network page. */
export function resolveNotice(
  notice: NoticeKind,
  ref: string,
  role?: string
): { kind: NotificationKind; href?: string } {
  const { kind, href } = NOTICE_TARGETS[notice];
  if (kind === NotificationKind.NETWORK && role?.toUpperCase() === PersonaTier.F2) {
    return { kind: NotificationKind.ACCOUNT };
  }
  return { kind, href: href?.(ref) };
}
