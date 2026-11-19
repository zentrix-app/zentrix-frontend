import Link from 'next/link';
import { redirect } from 'next/navigation';
import { getTranslations } from 'next-intl/server';

import { Icons } from '@/components/icons';
import PageContainer from '@/components/layout/page-container';
import { ZButton, ZCard } from '@/components/zentrix/primitives';
import { ROUTES } from '@/config/routes';
import { DEFAULT_TRADE_TICKET } from '@/features/trades/data/mock';
import { getViewPersona } from '@/lib/view-persona.server';

// No trade list yet: open the sample trade; unlinked traders have none
export default async function TradesPage() {
  const persona = await getViewPersona();
  if (persona !== 'f2-unlinked') {
    redirect(`${ROUTES.DASHBOARD.TRADES}/${DEFAULT_TRADE_TICKET}`);
  }

  const t = await getTranslations('trade.empty');
  return (
    <PageContainer pageTitle={t('title')}>
      <ZCard className='items-center gap-3 px-6 py-16 text-center'>
        <span className='bg-z-warn-soft text-z-warn inline-flex size-12 items-center justify-center rounded-2xl'>
          <Icons.zLink size={22} />
        </span>
        <div className='text-[15px] font-semibold'>{t('heading')}</div>
        <p className='text-z-muted m-0 max-w-[420px] text-[13px]'>{t('body')}</p>
        <ZButton asChild variant='primary' className='mt-2'>
          <Link href={`${ROUTES.DASHBOARD.OVERVIEW}#link-agent`}>{t('cta')}</Link>
        </ZButton>
      </ZCard>
    </PageContainer>
  );
}
