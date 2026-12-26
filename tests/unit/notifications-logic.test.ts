import { describe, expect, it } from 'bun:test';
import {
  getAvailableFilters,
  matchesFilter,
  NotificationFilter
} from '@/features/notifications/filters';
import {
  formatDayLabel,
  getDayKeys,
  groupByDay,
  sortNewestFirst
} from '@/features/notifications/groups';
import { toNotificationsResponse } from '@/features/notifications/mappers';
import { notificationsResponseSchema } from '@/features/notifications/schema';
import {
  NotificationStatus,
  NotificationKind,
  type Notification
} from '@/features/notifications/types';

const make = (id: string, createdAt: string, extra: Partial<Notification> = {}): Notification => ({
  id,
  title: id,
  body: 'body',
  status: NotificationStatus.UNREAD,
  createdAt,
  ...extra
});

describe('notification filters', () => {
  it('matches by status and kind, treating a missing kind as system', () => {
    const rebate = make('a', '2026-11-22T10:00:00Z', { kind: NotificationKind.COMMISSION });
    const read = make('b', '2026-11-22T10:00:00Z', { status: NotificationStatus.READ });

    expect(matchesFilter(rebate, NotificationFilter.ALL)).toBe(true);
    expect(matchesFilter(rebate, NotificationFilter.MONEY)).toBe(true);
    expect(matchesFilter(rebate, NotificationFilter.WITHDRAWAL)).toBe(false);
    expect(matchesFilter(read, NotificationFilter.UNREAD)).toBe(false);
    expect(matchesFilter(read, NotificationFilter.SYSTEM)).toBe(true);
  });

  it('hides the network filter for traders', () => {
    expect(getAvailableFilters(true)).not.toContain(NotificationFilter.NETWORK);
    expect(getAvailableFilters(false)).toContain(NotificationFilter.NETWORK);
  });
});

describe('notification groups', () => {
  it('sorts newest first and groups consecutive items by Ho Chi Minh day', () => {
    const sorted = sortNewestFirst([
      make('old', '2026-11-20T03:00:00Z'),
      make('new', '2026-11-22T03:00:00Z'),
      make('same-day', '2026-11-22T01:00:00Z')
    ]);

    expect(sorted.map((n) => n.id)).toEqual(['new', 'same-day', 'old']);
    const groups = groupByDay(sorted);
    expect(groups.map((g) => [g.key, g.items.map((n) => n.id)])).toEqual([
      ['2026-11-22', ['new', 'same-day']],
      ['2026-11-20', ['old']]
    ]);
  });

  it('derives today/yesterday keys and capitalised day labels', () => {
    expect(getDayKeys(new Date('2026-11-22T03:00:00Z'))).toEqual({
      today: '2026-11-22',
      yesterday: '2026-11-21'
    });
    const label = formatDayLabel('2026-11-22T03:00:00Z');
    expect(label.charAt(0)).toBe(label.charAt(0).toUpperCase());
  });
});

describe('notifications schema and mapper', () => {
  const item = {
    id: 'n',
    title: 't',
    body: 'b',
    status: 'unread',
    createdAt: '2026-11-22T10:00:00Z'
  };

  it('normalises kind casing, and drops unknown kinds', () => {
    const { notifications } = notificationsResponseSchema.parse({
      notifications: [
        { ...item, kind: 'COMMISSION' },
        { ...item, id: 'm', kind: 'mystery' },
        { ...item, id: 'o' }
      ]
    });

    expect(notifications.map((n) => n.kind)).toEqual([
      NotificationKind.COMMISSION,
      undefined,
      undefined
    ]);
  });

  it('defaults an invalid status to unread', () => {
    const { notifications } = notificationsResponseSchema.parse({
      notifications: [{ ...item, status: 'weird' }]
    });
    expect(notifications[0].status).toBe(NotificationStatus.UNREAD);
  });

  it('derives counts when the gateway omits them', () => {
    const dto = notificationsResponseSchema.parse({
      notifications: [item, { ...item, id: 'r', status: 'read' }]
    });

    expect(toNotificationsResponse(dto)).toMatchObject({ total: 2, unreadCount: 1 });
    expect(toNotificationsResponse({ ...dto, total: 9, unreadCount: 4 })).toMatchObject({
      total: 9,
      unreadCount: 4
    });
  });
});
