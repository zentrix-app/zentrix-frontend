import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { Icons } from '@/components/icons';
import { zText } from '@/components/zentrix/primitives';
import { formatDateTime } from '@/lib/format-date';
import { TOUCH_TARGET } from '@/lib/touch-target';
import { cn } from '@/lib/utils';

interface TradesSnapshotBarProps {
  // Set while paging: trades that closed later are left out
  asOf?: string;
  latestAt?: string;
  latestHref: string;
}

/** How far the listed trades reach, so a delayed feed does not look like missing trades. */
export function TradesSnapshotBar({ asOf, latestAt, latestHref }: TradesSnapshotBarProps) {
  const t = useTranslations('trade.list');
  if (!asOf && !latestAt) return null;

  return (
    <div className='border-z-line-soft bg-z-sunken flex min-h-10 flex-wrap items-center justify-between gap-x-3 border-b px-6 py-1 text-[12px] max-[700px]:px-4 pointer-coarse:min-h-12'>
      <span className='num text-z-muted'>
        {asOf
          ? t('snapshot', { time: formatDateTime(asOf) })
          : latestAt && t('dataUntil', { time: formatDateTime(latestAt) })}
      </span>
      {asOf && (
        <Link
          href={latestHref}
          className={cn(
            TOUCH_TARGET,
            zText.link,
            'inline-flex items-center gap-1.5 py-1 font-semibold'
          )}
        >
          <Icons.refresh size={13} />
          {t('latest')}
        </Link>
      )}
    </div>
  );
}
