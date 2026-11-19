'use client';

import * as React from 'react';
import { useTranslations } from 'next-intl';
import { toast } from 'sonner';

import { Icons } from '@/components/icons';
import { ZCard, ZCardBody, ZCardHeader, ZIconTile } from '@/components/zentrix/primitives';
import { cn } from '@/lib/utils';

type Channel = 'web' | 'email' | 'telegram';

const CHANNEL_ICON: Record<Channel, keyof typeof Icons> = {
  web: 'zBell',
  email: 'mail',
  telegram: 'send'
};

function Toggle({
  checked,
  disabled,
  label,
  onChange
}: {
  checked: boolean;
  disabled?: boolean;
  label: string;
  onChange: (next: boolean) => void;
}) {
  return (
    <button
      type='button'
      role='switch'
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className={cn(
        'focus-visible:outline-z-primary relative inline-flex h-6 w-10 shrink-0 cursor-pointer items-center rounded-full transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 disabled:cursor-not-allowed disabled:opacity-60',
        checked ? 'bg-z-primary' : 'bg-z-surface2 border-z-line2 border'
      )}
    >
      <span
        className={cn(
          'bg-z-surface absolute size-[18px] rounded-full shadow-sm transition-[left]',
          checked ? 'left-[19px]' : 'left-[3px]'
        )}
      />
    </button>
  );
}

// UI-only: channel preferences are kept in local state until the API exists
export function NotificationChannelsCard() {
  const t = useTranslations('notificationsCenter.channels');
  const [state, setState] = React.useState<Record<Channel, boolean>>({
    web: true,
    email: true,
    telegram: false
  });

  const rows: { channel: Channel; hint: string; locked?: boolean }[] = [
    { channel: 'web', hint: t('webHint'), locked: true },
    { channel: 'email', hint: t('emailHint') },
    { channel: 'telegram', hint: t('telegramHint') }
  ];

  return (
    <ZCard aria-label={t('title')}>
      <ZCardHeader title={t('title')} />
      <ZCardBody className='gap-1 pt-3'>
        {rows.map(({ channel, hint, locked }) => {
          const Icon = Icons[CHANNEL_ICON[channel]];
          return (
            <div
              key={channel}
              className='border-z-line-soft flex items-center gap-3 border-t py-3 first:border-t-0'
            >
              <ZIconTile tone={state[channel] ? 'pri' : 'neu'} size='sm'>
                <Icon size={16} />
              </ZIconTile>
              <span className='min-w-0 flex-1'>
                <span className='block text-[13px] font-semibold'>{t(channel)}</span>
                <span className='text-z-muted block text-[11px]'>{hint}</span>
              </span>
              <Toggle
                checked={state[channel]}
                disabled={locked}
                label={t(channel)}
                onChange={(next) => {
                  setState((s) => ({ ...s, [channel]: next }));
                  toast.success(t('saved'));
                }}
              />
            </div>
          );
        })}
      </ZCardBody>
    </ZCard>
  );
}
