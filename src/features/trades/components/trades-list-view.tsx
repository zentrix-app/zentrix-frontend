import { getTranslations } from 'next-intl/server';
import PageContainer from '@/components/layout/page-container';
import { ZCard, ZCardBody } from '@/components/zentrix/primitives';
import { NoAgentNotice } from '@/features/home/components/no-agent-notice';
import type { PaginationMeta } from '@/lib/services/service-types';
import { FALLBACK_TRADE_SCOPE } from '../constants';
import type { EarningsSummary, MyRates } from '../earnings-types';
import type { TradeListItem, TradeMemberOption, TradeScope } from '../types';
import { EarningsCard } from './earnings-card';
import { RateNotice } from './rate-notice';
import { TradesLedger } from './trades-ledger';

interface TradesListViewProps {
  trades: TradeListItem[];
  members?: TradeMemberOption[];
  showTraderColumn?: boolean;
  scope?: TradeScope;
  pagination?: PaginationMeta;
  // Undefined hides the card (older backend); null lets the card load it itself
  earnings?: EarningsSummary | null;
  rates?: MyRates | null;
  // The broker can take a trader out of a branch; his past trades stay
  hasNoAgent?: boolean;
  snapshotAt?: string;
  latestAt?: string;
}

export async function TradesListView({
  trades,
  members = [],
  showTraderColumn = false,
  scope = FALLBACK_TRADE_SCOPE,
  pagination,
  snapshotAt,
  latestAt,
  earnings,
  rates = null,
  hasNoAgent = false
}: TradesListViewProps) {
  const t = await getTranslations('trade.list');

  return (
    <PageContainer pageTitle={t('title')}>
      {hasNoAgent ? <NoAgentNotice /> : <RateNotice rates={rates} />}
      {earnings !== undefined && <EarningsCard initial={earnings} />}
      <ZCard>
        <ZCardBody className='p-0 max-[700px]:p-0'>
          <TradesLedger
            trades={trades}
            members={members}
            showTraderColumn={showTraderColumn}
            scope={scope}
            pagination={pagination}
            snapshotAt={snapshotAt}
            latestAt={latestAt}
          />
        </ZCardBody>
      </ZCard>
    </PageContainer>
  );
}
