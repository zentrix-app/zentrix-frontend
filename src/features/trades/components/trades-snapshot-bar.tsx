import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { Icons } from '@/components/icons';
import { zText } from '@/components/zentrix/primitives';
import { formatDateTime } from '@/lib/format-date';
import { cn } from '@/lib/utils';

interface TradesSnapshotBarProps {
  asOf: string;
  latestHref: string;
}

/** Tells that newer trades are left out while paging, and leads back to them. */
export function TradesSnapshotBar({ asOf, latestHref }: TradesSnapshotBarProps) {
  const t = useTranslations('trade.list');
  return (
    <div className='border-z-line-soft bg-z-sunken flex flex-wrap items-center justify-between gap-x-3 gap-y-1 border-b px-6 py-2 text-[12px] max-[700px]:px-4'>
      <span className='text-z-muted'>{t('snapshot', { time: formatDateTime(asOf) })}</span>
      <Link
        href={latestHref}
        className={cn(zText.link, 'inline-flex items-center gap-1.5 py-1 font-semibold')}
      >
        <Icons.refresh size={13} />
        {t('latest')}
      </Link>
    </div>
  );
}
