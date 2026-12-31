import { useTranslations } from 'next-intl';

import { Icons } from '@/components/icons';
import { ZNote } from '@/components/zentrix/primitives';
import type { RateGap } from '@/features/network/types';

interface RateGapNoticeProps {
  gaps: RateGap[];
}

/** Warns a member whose trades pay less, or nothing, because a deal is not set. */
export function RateGapNotice({ gaps }: RateGapNoticeProps) {
  const t = useTranslations('home.rateGap');

  return gaps.map((gap) => (
    <ZNote key={gap} className='border-z-warn-soft bg-z-warn-soft text-z-text2'>
      <Icons.zInfo size={16} className='text-z-warn mt-px shrink-0' />
      <span className='min-w-0'>
        <strong className='text-z-fg font-semibold'>{t(`${gap}.title`)}</strong> {t(`${gap}.text`)}
      </span>
    </ZNote>
  ));
}
