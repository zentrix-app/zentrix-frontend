'use client';

import { useTranslations } from 'next-intl';
import { ZCard, ZCardBody } from '@/components/zentrix/primitives';
import { RateBase, type R2HistoryEntry } from '../types';
import { DealWarning } from './deal-preview';
import { R1History } from './r1-history';
import { R2DealPanel } from './r2-deal-panel';
import { RateText } from './rate-text';

interface BranchRatesCardProps {
  // The F1's own R1: null without a deal, undefined when the backend does not tell
  receivedRate: number | null | undefined;
  // Null when no R2 deal is set yet
  rate: number | null;
  draft: number | null;
  presets: number[];
  history: R2HistoryEntry[];
  onSave: (rate: number) => Promise<void>;
}

/** Tells an F1 why the whole branch earns nothing. */
export function NoR1Warning({ receivedRate }: Pick<BranchRatesCardProps, 'receivedRate'>) {
  const t = useTranslations('network.branch.rates');
  // Undefined is unknown, not missing
  if (receivedRate === undefined || receivedRate) return null;
  return <DealWarning>{t(receivedRate === null ? 'noR1' : 'zeroR1')}</DealWarning>;
}

/** What the branch gets of the broker's payment, and the form for what the traders get of that. */
export function BranchRatesCard({
  receivedRate,
  rate,
  draft,
  presets,
  history,
  onSave
}: BranchRatesCardProps) {
  const t = useTranslations('network.branch.rates');

  return (
    <ZCard aria-label={t('title')}>
      <ZCardBody className='gap-[18px] p-6 max-[700px]:p-4'>
        {receivedRate !== undefined && (
          <div className='border-z-line-soft flex flex-wrap items-baseline justify-between gap-x-3 border-b pb-4 text-[13px]'>
            <span>{t('received')}</span>
            <span className='num font-bold'>
              <RateText rate={receivedRate} base={RateBase.TOTAL} />
            </span>
          </div>
        )}
        <R2DealPanel
          rate={rate}
          draft={draft}
          receivedRate={receivedRate}
          presets={presets}
          onSave={onSave}
        />
        <R1History entries={history} base={RateBase.BRANCH} />
      </ZCardBody>
    </ZCard>
  );
}
