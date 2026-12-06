import Link from 'next/link';
import { getTranslations } from 'next-intl/server';
import { Icons } from '@/components/icons';
import PageContainer from '@/components/layout/page-container';
import { ZButton, ZCard } from '@/components/zentrix/primitives';
import { ROUTES } from '@/config/routes';
import { LinkAgentCard } from '@/features/home/components/link-agent-card';

interface TradesEmptyViewProps {
  showLinkForm?: boolean;
}

export async function TradesEmptyView({ showLinkForm = false }: TradesEmptyViewProps) {
  const t = await getTranslations('trade.empty');
  return (
    <PageContainer pageTitle={t('title')}>
      <div className='flex flex-col gap-5'>
        <ZCard className='items-center gap-3 px-6 py-12 text-center'>
          <span className='bg-z-warn-soft text-z-warn inline-flex size-12 items-center justify-center rounded-2xl'>
            <Icons.zLink size={22} />
          </span>
          <div className='text-[15px] font-semibold'>{t('heading')}</div>
          <p className='text-z-muted m-0 max-w-[420px] text-[13px]'>{t('body')}</p>
          <ZButton asChild variant='primary' className='mt-2'>
            <Link href={showLinkForm ? '#link-agent' : `${ROUTES.DASHBOARD.TRADES}#link-agent`}>
              {t('cta')}
            </Link>
          </ZButton>
        </ZCard>
        {showLinkForm && <LinkAgentCard />}
      </div>
    </PageContainer>
  );
}
