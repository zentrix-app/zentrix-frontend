import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { Icons } from '@/components/icons';
import { ZNote, zText } from '@/components/zentrix/primitives';
import { ROUTES } from '@/config/routes';
import { cn } from '@/lib/utils';
import { PersonaTier } from '@/lib/view-persona';
import type { MyRates } from '../earnings-types';

type RateNoticeKey = 'noBranchRate' | 'zeroBranchRate' | 'noTraderRate' | 'noRebate';

function rateNoticeKey({ role, received, given, earns }: MyRates): RateNoticeKey | null {
  if (role === PersonaTier.F2) return earns ? null : 'noRebate';
  if (role !== PersonaTier.F1) return null;
  if (!earns) return received ? 'zeroBranchRate' : 'noBranchRate';
  return given ? null : 'noTraderRate';
}

interface RateNoticeProps {
  // Null when unknown; nothing is claimed then
  rates: MyRates | null;
}

/** Says out loud that a missing or zero rate leaves somebody without money. */
export function RateNotice({ rates }: RateNoticeProps) {
  const t = useTranslations('trade.rates');
  const key = rates && rateNoticeKey(rates);
  if (!key) return null;
  return (
    <ZNote role='status' className='border-z-warn-soft bg-z-warn-soft text-[13px]'>
      <Icons.zInfo size={16} className='text-z-warn mt-0.5 shrink-0' />
      <span className='min-w-0'>
        {t(key)}{' '}
        {key === 'noTraderRate' && (
          <Link href={ROUTES.DASHBOARD.NETWORK} className={cn(zText.link, 'font-semibold')}>
            {t('setTraderRate')}
          </Link>
        )}
      </span>
    </ZNote>
  );
}
