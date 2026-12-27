import { getTranslations } from 'next-intl/server';
import { Icons } from '@/components/icons';
import PageContainer from '@/components/layout/page-container';
import { ZCard, ZIconTile } from '@/components/zentrix/primitives';
import { NoAgentNotice } from '@/features/home/components/no-agent-notice';
import { ViewPersona } from '@/lib/view-persona';
import type { MyRates } from '../earnings-types';
import { RateNotice } from './rate-notice';

interface TradesEmptyViewProps {
  persona: ViewPersona;
  rates?: MyRates | null;
}

const COPY_KEY: Record<ViewPersona, 'f0' | 'f1' | 'f2' | 'unlinked'> = {
  [ViewPersona.F0]: 'f0',
  [ViewPersona.F1]: 'f1',
  [ViewPersona.F2]: 'f2',
  [ViewPersona.F2_UNLINKED]: 'unlinked'
};

export async function TradesEmptyView({ persona, rates = null }: TradesEmptyViewProps) {
  const t = await getTranslations('trade.empty');
  const copy = COPY_KEY[persona];

  return (
    <PageContainer pageTitle={t(`${copy}.title`)}>
      {persona === ViewPersona.F2_UNLINKED ? (
        <NoAgentNotice />
      ) : (
        <>
          <RateNotice rates={rates} />
          <ZCard className='items-center gap-3 px-6 py-12 text-center'>
            <ZIconTile tone='neu' className='size-12 rounded-2xl'>
              <Icons.zLayers size={22} />
            </ZIconTile>
            <div className='text-[15px] font-semibold'>{t(`${copy}.heading`)}</div>
            <p className='text-z-muted m-0 max-w-[420px] text-[13px]'>{t(`${copy}.body`)}</p>
          </ZCard>
        </>
      )}
    </PageContainer>
  );
}
