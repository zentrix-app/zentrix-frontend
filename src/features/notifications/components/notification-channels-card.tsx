'use client';

import { useTranslations } from 'next-intl';
import { toast } from 'sonner';

import { Icons } from '@/components/icons';
import { Skeleton } from '@/components/ui/skeleton';
import { Switch } from '@/components/ui/switch';
import { ZButton, ZCard, ZCardBody, ZCardHeader, ZIconTile } from '@/components/zentrix/primitives';
import { useActionErrorText } from '@/hooks/use-action-error-text';
import { useEmailPreference, useSetEmailPreference } from '../queries';

/** Email can be turned off, except for security notices. The inbox has no switch, so it is not listed. */
export function NotificationChannelsCard() {
  const t = useTranslations('notificationsCenter.channels');
  const tCommon = useTranslations('common');
  const actionErrorText = useActionErrorText();
  const preference = useEmailPreference();
  const setPreference = useSetEmailPreference();
  // The switch follows the finger while saving and returns if that fails
  const enabled = setPreference.isPending ? setPreference.variables : preference.data;

  async function handleToggle(next: boolean): Promise<void> {
    try {
      await setPreference.mutateAsync(next);
      toast.success(t(next ? 'emailOn' : 'emailOff'));
    } catch (error) {
      toast.error(t('saveFailed'), { description: actionErrorText(error) });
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
      <ZCardBody className='pt-3'>
        <div className='flex items-center gap-3 py-3'>
          <ZIconTile tone={enabled ? 'pri' : 'neu'} size='sm'>
            <Icons.mail size={16} />
          </ZIconTile>
          <span className='min-w-0 flex-1'>
            <span className='block text-[13px] font-semibold'>{t('email')}</span>
            <span className='text-z-muted block text-[12px]'>{t('emailHint')}</span>
          </span>
          {renderEmailControl()}
        </div>
      </ZCardBody>
    </ZCard>
  );
}
