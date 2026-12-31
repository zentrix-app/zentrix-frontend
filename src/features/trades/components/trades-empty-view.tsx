import { getTranslations } from 'next-intl/server';
import { Icons } from '@/components/icons';
import PageContainer from '@/components/layout/page-container';
import { ZCard } from '@/components/zentrix/primitives';
import { NoAgentText } from '@/features/home/components/no-agent-notice';
import { RateGapNotice } from '@/features/home/components/rate-gap-notice';
import type { RateGap } from '@/features/network/types';

interface TradesEmptyViewProps {
  hasNoAgent?: boolean;
  rateGaps?: RateGap[];
}

export async function TradesEmptyView({ hasNoAgent = false, rateGaps = [] }: TradesEmptyViewProps) {
  const t = await getTranslations('trade.empty');
  const tNoAgent = await getTranslations('home.noAgent');
  return (
    <PageContainer pageTitle={t('title')}>
      <RateGapNotice gaps={rateGaps} />
      <ZCard className='items-center gap-3 px-6 py-12 text-center'>
        <span className='bg-z-warn-soft text-z-warn inline-flex size-12 items-center justify-center rounded-2xl'>
          <Icons.zLink size={22} />
        </span>
        <div className='text-[15px] font-semibold'>
          {hasNoAgent ? tNoAgent('title') : t('heading')}
        </div>
        <p className='text-z-muted m-0 max-w-[420px] text-[13px]'>
          {hasNoAgent ? <NoAgentText /> : t('body')}
        </p>
      </ZCard>
    </PageContainer>
  );
}
