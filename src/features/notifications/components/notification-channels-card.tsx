'use client';

import { useTranslations } from 'next-intl';

import { Icons } from '@/components/icons';
import { ZCard, ZCardBody, ZCardHeader, ZIconTile, ZPill } from '@/components/zentrix/primitives';
import { PreferenceChannel } from '../types';

const CHANNEL_ICON: Record<PreferenceChannel, keyof typeof Icons> = {
  [PreferenceChannel.WEB]: 'zBell',
  [PreferenceChannel.EMAIL]: 'mail',
  [PreferenceChannel.TELEGRAM]: 'send'
};

const CHANNEL_ROWS: ReadonlyArray<{
  channel: PreferenceChannel;
  hintKey: 'webHint' | 'emailHint' | 'telegramHint';
  alwaysOn?: boolean;
}> = [
  { channel: PreferenceChannel.WEB, hintKey: 'webHint', alwaysOn: true },
  { channel: PreferenceChannel.EMAIL, hintKey: 'emailHint' },
  { channel: PreferenceChannel.TELEGRAM, hintKey: 'telegramHint' }
];

/** Web is always on; the other channels cannot be changed until the backend stores a choice. */
export function NotificationChannelsCard() {
  const t = useTranslations('notificationsCenter.channels');
  const tCommon = useTranslations('common');

  return (
    <ZCard aria-label={t('title')}>
      <ZCardHeader title={t('title')} />
      <ZCardBody className='gap-1 pt-3'>
        {CHANNEL_ROWS.map(({ channel, hintKey, alwaysOn }) => {
          const Icon = Icons[CHANNEL_ICON[channel]];
          return (
            <div
              key={channel}
              className='border-z-line-soft flex items-center gap-3 border-t py-3 first:border-t-0'
            >
              <ZIconTile tone={alwaysOn ? 'pri' : 'neu'} size='sm'>
                <Icon size={16} />
              </ZIconTile>
              <span className='min-w-0 flex-1'>
                <span className='block text-[13px] font-semibold'>{t(channel)}</span>
                <span className='text-z-muted block text-[11px]'>{t(hintKey)}</span>
              </span>
              {!alwaysOn && <ZPill tone='neu'>{tCommon('notAvailableYet')}</ZPill>}
            </div>
          );
        })}
      </ZCardBody>
    </ZCard>
  );
}
