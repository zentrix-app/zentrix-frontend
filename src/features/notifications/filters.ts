import { NotificationKind, type Notification } from './types';

export enum NotificationFilter {
  ALL = 'all',
  UNREAD = 'unread',
  MONEY = 'money',
  WITHDRAWAL = 'withdrawal',
  NETWORK = 'network',
  SYSTEM = 'system'
}

const FILTER_KINDS: ReadonlyMap<NotificationFilter, ReadonlySet<string>> = new Map([
  [NotificationFilter.MONEY, new Set([NotificationKind.COMMISSION, NotificationKind.CLAWBACK])],
  [NotificationFilter.WITHDRAWAL, new Set([NotificationKind.WITHDRAWAL])],
  [NotificationFilter.NETWORK, new Set([NotificationKind.NETWORK])],
  [NotificationFilter.SYSTEM, new Set([NotificationKind.SYSTEM])]
]);

const BASE_FILTERS = [
  NotificationFilter.ALL,
  NotificationFilter.UNREAD,
  NotificationFilter.MONEY,
  NotificationFilter.WITHDRAWAL
];

/** Network events don't exist for traders, so their filter bar omits them. */
export function getAvailableFilters(isTrader: boolean): NotificationFilter[] {
  return isTrader
    ? [...BASE_FILTERS, NotificationFilter.SYSTEM]
    : [...BASE_FILTERS, NotificationFilter.NETWORK, NotificationFilter.SYSTEM];
}

export function matchesFilter(notification: Notification, filter: NotificationFilter): boolean {
  if (filter === NotificationFilter.ALL) return true;
  if (filter === NotificationFilter.UNREAD) return notification.status === 'unread';
  return FILTER_KINDS.get(filter)?.has(notification.kind ?? NotificationKind.SYSTEM) ?? false;
}
