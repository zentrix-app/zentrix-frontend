import { PageShellSkeleton } from '@/components/layout/page-container';
import { ZGrid } from '@/components/zentrix/primitives';
import {
  CommissionSkeletonCard,
  ListSkeletonCard,
  StatSkeletonCards,
  WalletSkeletonCard,
  type ListSkeletonConfig
} from './home-skeleton-blocks';

const ROW_XL = 'h-12 w-full rounded-xl';
const ROW_LG = 'h-12 w-full rounded-lg';

// Mid row (split + action items) and bottom row (top agents + activity feed)
const LIST_CARDS: readonly ListSkeletonConfig[] = [
  {
    key: 'split',
    span: 8,
    minHeightClass: 'min-h-[340px]',
    titleClass: 'h-5 w-40',
    actionClass: 'h-5 w-24',
    bodyClass: 'space-y-4 p-5',
    rowClasses: [ROW_XL, ROW_XL, ROW_XL]
  },
  {
    key: 'action-items',
    span: 4,
    minHeightClass: 'min-h-[340px]',
    titleClass: 'h-5 w-32',
    actionClass: 'h-6 w-8 rounded-full',
    bodyClass: 'gap-2.5 p-5',
    rowClasses: Array(3).fill('h-14 w-full rounded-[14px]')
  },
  {
    key: 'top-agents',
    span: 8,
    minHeightClass: 'min-h-[360px]',
    titleClass: 'h-5 w-44',
    actionClass: 'h-5 w-24',
    bodyClass: 'space-y-3 p-5',
    rowClasses: ['h-10 w-full rounded-lg', ROW_LG, ROW_LG, ROW_LG]
  },
  {
    key: 'activity-feed',
    span: 4,
    minHeightClass: 'min-h-[360px]',
    titleClass: 'h-5 w-36',
    actionClass: 'h-5 w-12',
    bodyClass: 'space-y-3 p-5',
    rowClasses: [ROW_LG, ROW_LG, ROW_LG, ROW_LG]
  }
];

// Shared by the route loading UI and the home views while data loads
export function HomeSkeleton() {
  return (
    <PageShellSkeleton hasEyebrow hasActions>
      <ZGrid>
        <CommissionSkeletonCard />
        <WalletSkeletonCard />
        <StatSkeletonCards />
        {LIST_CARDS.map(({ key, ...card }) => (
          <ListSkeletonCard key={key} {...card} />
        ))}
      </ZGrid>
    </PageShellSkeleton>
  );
}
