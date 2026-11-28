import {
  MS_PER_DAY,
  NOTIFICATION_DATE_LOCALE,
  NOTIFICATION_DAY_KEY_LOCALE,
  NOTIFICATION_TIME_ZONE
} from './constants';
import type { Notification } from './types';

const dayKeyFormat = new Intl.DateTimeFormat(NOTIFICATION_DAY_KEY_LOCALE, {
  timeZone: NOTIFICATION_TIME_ZONE
});
const dayLabelFormat = new Intl.DateTimeFormat(NOTIFICATION_DATE_LOCALE, {
  weekday: 'long',
  day: '2-digit',
  month: '2-digit',
  timeZone: NOTIFICATION_TIME_ZONE
});

export interface NotificationGroup {
  key: string;
  items: Notification[];
}

export function parseSafeDate(iso?: string | null): Date {
  if (!iso) return new Date();
  const date = new Date(iso);
  return isNaN(date.getTime()) ? new Date() : date;
}

export function sortNewestFirst(notifications: Notification[]): Notification[] {
  return notifications.toSorted(
    (a, b) => parseSafeDate(b.createdAt).getTime() - parseSafeDate(a.createdAt).getTime()
  );
}

/** Groups an already sorted list into consecutive same-day buckets (Ho Chi Minh time). */
export function groupByDay(sorted: Notification[]): NotificationGroup[] {
  return sorted.reduce<NotificationGroup[]>((groups, notification) => {
    const key = dayKeyFormat.format(parseSafeDate(notification.createdAt));
    const last = groups.at(-1);
    if (last && last.key === key) last.items.push(notification);
    else groups.push({ key, items: [notification] });
    return groups;
  }, []);
}

export function getDayKeys(now: Date = new Date()): { today: string; yesterday: string } {
  return {
    today: dayKeyFormat.format(now),
    yesterday: dayKeyFormat.format(new Date(now.getTime() - MS_PER_DAY))
  };
}

export function formatDayLabel(sampleIso: string): string {
  const label = dayLabelFormat.format(parseSafeDate(sampleIso));
  return label.charAt(0).toUpperCase() + label.slice(1);
}
