'use client';

import Link from 'next/link';
import { useTranslations } from 'next-intl';

import { Icons } from '@/components/icons';
import { ZIconTile, type ZTone } from '@/components/zentrix/primitives';
import { cn } from '@/lib/utils';
import {
  MINUTES_PER_DAY,
  MINUTES_PER_HOUR,
  MS_PER_MINUTE,
  NOTIFICATION_DATE_LOCALE,
  NOTIFICATION_TIME_ZONE
} from '../constants';
import { NotificationKind, type Notification } from '../types';

interface KindStyle {
  tone: ZTone;
  icon: keyof typeof Icons;
}

const DEFAULT_KIND_STYLE: KindStyle = { tone: 'warn', icon: 'zInfo' };

const KIND_STYLES: ReadonlyMap<string, KindStyle> = new Map<string, KindStyle>([
  [NotificationKind.COMMISSION, { tone: 'up', icon: 'zCoins' }],
  [NotificationKind.CLAWBACK, { tone: 'down', icon: 'zUndo' }],
  [NotificationKind.WITHDRAWAL, { tone: 'neu', icon: 'zCheck' }],
  [NotificationKind.NETWORK, { tone: 'info', icon: 'zUserPlus' }],
  [NotificationKind.SYSTEM, DEFAULT_KIND_STYLE]
]);

const dayFormat = new Intl.DateTimeFormat(NOTIFICATION_DATE_LOCALE, {
  day: '2-digit',
  month: '2-digit',
  timeZone: NOTIFICATION_TIME_ZONE
});

// Relative to the mock clock so SSR and hydration agree
export function useRelativeTime(): (iso?: string | null) => string {
  const t = useTranslations('notificationsCenter.time');
  return (iso) => {
    if (!iso) return t('justNow');
    const timestamp = Date.parse(iso);
    if (isNaN(timestamp)) return t('justNow');

    const minutes = Math.floor((Date.now() - timestamp) / MS_PER_MINUTE);
    if (minutes < 1) return t('justNow');
    if (minutes < MINUTES_PER_HOUR) return t('minutes', { n: minutes });
    if (minutes < MINUTES_PER_DAY) return t('hours', { n: Math.floor(minutes / MINUTES_PER_HOUR) });
    return dayFormat.format(new Date(timestamp));
  };
}

export interface NotificationRowProps {
  notification: Notification;
  onOpen: (id: string) => void;
  dense?: boolean;
}

export function NotificationRow({ notification: n, onOpen, dense }: NotificationRowProps) {
  const t = useTranslations('notificationsCenter');
  const relative = useRelativeTime();
  const rawKind = typeof n?.kind === 'string' ? n.kind.toLowerCase() : NotificationKind.SYSTEM;
  const style = KIND_STYLES.get(rawKind) ?? DEFAULT_KIND_STYLE;
  const Icon = Icons[style.icon] ?? Icons.zInfo;
  const unread = n.status === 'unread';

  const body = (
    <>
      <ZIconTile tone={style.tone} size='sm'>
        <Icon size={16} />
      </ZIconTile>
      <span className='min-w-0 flex-1'>
        <span className={cn('block text-[13px]', unread ? 'font-semibold' : 'font-medium')}>
          {n.title}
        </span>
        <span className='text-z-muted block truncate text-[12px]'>{n.body}</span>
      </span>
      <span className='flex shrink-0 flex-col items-end gap-1.5'>
        <span className='text-z-muted text-[11px] whitespace-nowrap'>{relative(n.createdAt)}</span>
        {unread && (
          <span
            className='bg-z-primary size-2 rounded-full'
            role='img'
            aria-label={t('unreadDot')}
          />
        )}
      </span>
    </>
  );

  const className = cn(
    'hover:bg-z-hover text-z-fg hover:text-z-fg flex w-full items-start gap-3 rounded-xl text-left',
    dense ? 'px-3 py-2.5' : 'px-3 py-3',
    unread && !dense && 'bg-z-primary-softer'
  );

  return n.href ? (
    <Link href={n.href} className={className} onClick={() => onOpen(n.id)}>
      {body}
    </Link>
  ) : (
    <button type='button' className={cn(className, 'cursor-pointer')} onClick={() => onOpen(n.id)}>
      {body}
    </button>
  );
}
