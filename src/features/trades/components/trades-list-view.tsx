import Link from 'next/link';
import { getTranslations } from 'next-intl/server';
import { Icons } from '@/components/icons';
import PageContainer from '@/components/layout/page-container';
import { ZButton, ZCard, ZCardBody } from '@/components/zentrix/primitives';
import { ROUTES } from '@/config/routes';
import type { TradeListItem, TradeMemberOption, TradesLedgerFilters } from '../types';
import { TradesLedger } from './trades-ledger';

interface TradesListViewProps {
  trades: TradeListItem[];
  members?: TradeMemberOption[];
  initialFilters?: Partial<TradesLedgerFilters>;
  showTraderColumn?: boolean;
}

export async function TradesListView({
  trades,
  members = [],
  initialFilters,
  showTraderColumn = false
}: TradesListViewProps) {
  const t = await getTranslations('trade.list');

  return (
    <PageContainer
      pageTitle={t('title')}
      pageDescription={t('description')}
      pageHeaderAction={
        showTraderColumn ? (
          <ZButton asChild>
            <Link href={ROUTES.DASHBOARD.NETWORK}>
              <Icons.zNetwork size={16} />
              {t('backToNetwork')}
            </Link>
          </ZButton>
        ) : undefined
      }
    >
      <ZCard>
        <ZCardBody className='p-0 pt-0'>
          <TradesLedger
            trades={trades}
            members={members}
            initialFilters={initialFilters}
            showTraderColumn={showTraderColumn}
          />
        </ZCardBody>
      </ZCard>
    </PageContainer>
  );
}
