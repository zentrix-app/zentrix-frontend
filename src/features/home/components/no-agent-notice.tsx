'use client';

import Link from 'next/link';
import { useTranslations } from 'next-intl';

import { Icons } from '@/components/icons';
import { ZCard, ZCardBody, ZIconTile, zText } from '@/components/zentrix/primitives';
import { ROUTES } from '@/config/routes';
import { useCurrentTenant } from '@/hooks/use-current-tenant';
import { cn } from '@/lib/utils';

/** Only the broker's data can place a member under an agent. */
export function NoAgentText() {
  const t = useTranslations('home.noAgent');
  const tenant = useCurrentTenant();

  return t.rich('text', {
    broker: tenant.exchange.name,
    support: (chunks) => (
      <Link href={ROUTES.DASHBOARD.SUPPORT} className={cn(zText.link, 'font-semibold')}>
        {chunks}
      </Link>
    )
  });
}

export function NoAgentNotice() {
  const t = useTranslations('home.noAgent');

  return (
    <ZCard aria-label={t('title')}>
      <ZCardBody className='flex-row items-start gap-3.5 p-6 max-[700px]:p-4'>
        <ZIconTile tone='warn' className='shrink-0'>
          <Icons.zInfo size={18} />
        </ZIconTile>
        <div className='min-w-0'>
          <h2 className='m-0 text-[15px] font-semibold'>{t('title')}</h2>
          <p className='text-z-text2 m-0 mt-1 max-w-[640px] text-[13px]'>
            <NoAgentText />
          </p>
        </div>
      </ZCardBody>
    </ZCard>
  );
}
