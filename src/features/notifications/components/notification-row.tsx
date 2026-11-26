'use client';

import Link from 'next/link';
import { useTranslations } from 'next-intl';

import { Icons } from '@/components/icons';
import { ZIconTile, type ZTone } from '@/components/zentrix/primitives';
import { cn } from '@/lib/utils';
import type { Notification } from '../types';

const DEFAULT_KIND_STYLE: { tone: ZTone; icon: keyof typeof Icons } = {
  tone: 'warn',
  icon: 'zInfo'
};

const KIND_STYLE: Record<string, { tone: ZTone; icon: keyof typeof Icons }> = {
  commission: { tone: 'up', icon: 'zCoins' },
  clawback: { tone: 'down', icon: 'zUndo' },
  withdrawal: { tone: 'neu', icon: 'zCheck' },
  network: { tone: 'info', icon: 'zUserPlus' },
  system: { tone: 'warn', icon: 'zInfo' }
};

const dayFormat = new Intl.DateTimeFormat('vi-VN', {
  day: '2-digit',
  month: '2-digit',
  timeZone: 'Asia/Ho_Chi_Minh'
});

// Relative to the mock clock so SSR and hydration agree
export function useRelativeTime(): (iso?: string | null) => string {
  const t = useTranslations('notificationsCenter.time');
  return (iso) => {
    if (!iso) return t('justNow');
    const timestamp = Date.parse(iso);
    if (isNaN(timestamp)) return t('justNow');

    const minutes = Math.floor((Date.now() - timestamp) / 60_000);
    if (minutes < 1) return t('justNow');
    if (minutes < 60) return t('minutes', { n: minutes });
    if (minutes < 24 * 60) return t('hours', { n: Math.floor(minutes / 60) });
    const date = new Date(timestamp);
    return isNaN(date.getTime()) ? t('justNow') : dayFormat.format(date);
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
  const rawKind = typeof n?.kind === 'string' ? n.kind.toLowerCase() : 'system';
  const style = KIND_STYLE[rawKind] ?? DEFAULT_KIND_STYLE;
  const Icon = style?.icon && Icons[style.icon] ? Icons[style.icon] : Icons.zInfo;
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
