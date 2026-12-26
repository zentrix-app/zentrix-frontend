import { PageShellSkeleton } from '@/components/layout/page-container';
import { ZGrid } from '@/components/zentrix/primitives';
import {
  BalanceCardSkeleton,
  WalletTabsSkeleton,
  WithdrawalHistorySkeleton,
  WithdrawFormSkeleton
} from '@/features/wallet-center/components/wallet-skeletons';

export default function WalletLoading() {
  return (
    <PageShellSkeleton>
      <ZGrid>
        <BalanceCardSkeleton span={7} />
        <WithdrawFormSkeleton span={5} />
        <WalletTabsSkeleton />
        <WithdrawalHistorySkeleton span={12} />
      </ZGrid>
    </PageShellSkeleton>
  );
}
