'use client';

import { useTranslations } from 'next-intl';
import { formatAmount, formatPercent } from '@/lib/format-number';
import { shareOf } from '../format';
import { DealRateForm } from './deal-rate-form';
import { ShareRow } from './share-row';

// Preview base: every 100 USD the branch receives
const PREVIEW_BASE = 100;

interface R2DealPanelProps {
  // Null when no R2 deal is set yet
  rate: number | null;
  draft: number | null;
  presets: number[];
  traderCount: number;
  // Resolves once the backend stored the rate; rejects on failure
  onSave: (rate: number) => Promise<void>;
}

export function R2DealPanel({ rate, draft, presets, traderCount, onSave }: R2DealPanelProps) {
  const t = useTranslations('network.branch.r2');

  return (
    <DealRateForm
      t={t}
      currentRate={rate}
      draft={draft}
      presets={presets}
      previewTitle={t('previewTitle', { base: formatAmount(PREVIEW_BASE, 0) })}
      renderPreview={(current, next) => (
        <>
          <ShareRow
            label={t('traderReceives')}
            from={shareOf(PREVIEW_BASE, current)}
            to={shareOf(PREVIEW_BASE, next)}
          />
          <ShareRow
            label={t('youKeep')}
            from={PREVIEW_BASE - shareOf(PREVIEW_BASE, current)}
            to={PREVIEW_BASE - shareOf(PREVIEW_BASE, next)}
          />
        </>
      )}
      note={t('note', { count: traderCount })}
      savedText={(saved) => t('saved', { rate: formatPercent(saved), count: traderCount })}
      onSave={onSave}
    />
  );
}
