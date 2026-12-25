'use client';

import type * as React from 'react';
import { useTranslations } from 'next-intl';
import { toast } from 'sonner';

import { Icons } from '@/components/icons';
import { Skeleton } from '@/components/ui/skeleton';
import { Switch } from '@/components/ui/switch';
import { ZButton, ZCard, ZCardBody, ZCardHeader, ZIconTile } from '@/components/zentrix/primitives';
import { loadErrorReason } from '@/lib/services/load-error';
import { useEmailPreference, useSetEmailPreference } from '../queries';

interface ChannelRowProps {
  icon: 'zBell' | 'mail';
  active: boolean;
  label: string;
  hint: string;
  control?: React.ReactNode;
}

function ChannelRow({ icon, active, label, hint, control }: ChannelRowProps) {
  const Icon = Icons[icon];
  return (
    <div className='border-z-line-soft flex items-center gap-3 border-t py-3 first:border-t-0'>
      <ZIconTile tone={active ? 'pri' : 'neu'} size='sm'>
        <Icon size={16} />
      </ZIconTile>
      <span className='min-w-0 flex-1'>
        <span className='block text-[13px] font-semibold'>{label}</span>
        <span className='text-z-muted block text-[12px]'>{hint}</span>
      </span>
      {control}
    </div>
  );
}

/** The inbox is always on; email can be turned off, except for security notices. */
export function NotificationChannelsCard() {
  const t = useTranslations('notificationsCenter.channels');
  const tCommon = useTranslations('common');
  const preference = useEmailPreference();
  const setPreference = useSetEmailPreference();
  // The switch follows the finger while saving and returns if that fails
  const enabled = setPreference.isPending ? setPreference.variables : preference.data;

  async function handleToggle(next: boolean): Promise<void> {
    try {
      await setPreference.mutateAsync(next);
      toast.success(t(next ? 'emailOn' : 'emailOff'));
    } catch (error) {
      toast.error(t('saveFailed'), {
        description: tCommon(`loadErrors.${loadErrorReason(error)}`)
      });
    }
  }

  function renderEmailControl() {
    if (enabled !== undefined) {
      return (
        <Switch
          checked={enabled}
          disabled={setPreference.isPending}
          aria-label={t('emailAria')}
          onCheckedChange={(next) => void handleToggle(next)}
        />
      );
    }
    if (preference.isError) {
      return (
        <ZButton size='sm' onClick={() => void preference.refetch()}>
          {tCommon('retry')}
        </ZButton>
      );
    }
    return <Skeleton className='h-[1.15rem] w-8 rounded-full' />;
  }

  return (
    <ZCard aria-label={t('title')}>
      <ZCardHeader title={t('title')} />
      <ZCardBody className='gap-1 pt-3'>
        <ChannelRow icon='zBell' active label={t('web')} hint={t('webHint')} />
        <ChannelRow
          icon='mail'
          active={enabled === true}
          label={t('email')}
          hint={t('emailHint')}
          control={renderEmailControl()}
        />
      </ZCardBody>
    </ZCard>
  );
}
