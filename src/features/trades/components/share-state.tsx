import { useTranslations } from 'next-intl';
import { ZPill, type ZTone } from '@/components/zentrix/primitives';
import { ShareState, type OwnShare } from '../types';

const STATE_TONE: Record<Exclude<ShareState, ShareState.NONE>, ZTone> = {
  [ShareState.HELD]: 'warn',
  [ShareState.RELEASED]: 'up',
  [ShareState.RECALLED]: 'down'
};

interface ShareStatePillProps {
  mine: OwnShare;
  className?: string;
}

/** Where the viewer's money of a trade is now, or why there is none. */
export function ShareStatePill({ mine, className }: ShareStatePillProps) {
  const t = useTranslations('trade.share');
  if (mine.state === ShareState.NONE) {
    return (
      <span className='text-z-muted text-[12px] font-normal'>
        {t(`zero.${mine.zeroReason ?? 'unknown'}`)}
      </span>
    );
  }
  return (
    <ZPill tone={STATE_TONE[mine.state]} className={className}>
      {t(`state.${mine.state}`)}
    </ZPill>
  );
}
