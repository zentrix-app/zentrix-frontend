import { getTranslations } from 'next-intl/server';

import { Icons } from '@/components/icons';
import { ZIconTile } from '@/components/zentrix/primitives';

export async function NoRunningWithdrawal() {
  const t = await getTranslations('walletCenter.idle');

  return (
    <div className='border-z-line flex items-center gap-3 rounded-2xl border border-dashed px-5 py-[18px]'>
      <ZIconTile tone='neu' size='sm'>
        <Icons.zClock size={16} />
      </ZIconTile>
      <div className='min-w-0'>
        <div className='text-[13px] font-semibold'>{t('title')}</div>
        <div className='text-z-muted text-[11px]'>{t('description')}</div>
      </div>
    </div>
  );
}
