'use client';

import { useTranslations } from 'next-intl';
import { formatAmount, formatPercent } from '@/lib/format-number';
import { shareOf } from '../format';
import { PREVIEW_BASE, splitPreview } from '../split';
import { DealPreview, DealWarning } from './deal-preview';
import { DealRateForm } from './deal-rate-form';
import { ShareRow } from './share-row';

interface R2DealPanelProps {
  // Null when no R2 deal is set yet
  rate: number | null;
  draft: number | null;
  // The F1's own R1: null without a deal, undefined when the backend does not tell
  receivedRate: number | null | undefined;
  presets: number[];
  // Resolves once the backend stored the rate; rejects on failure
  onSave: (rate: number) => Promise<void>;
}

export function R2DealPanel({ rate, draft, receivedRate, presets, onSave }: R2DealPanelProps) {
  const t = useTranslations('network.branch.r2');
  const base = formatAmount(PREVIEW_BASE, 0);

  function renderPreview(current: number, next: number) {
    if (receivedRate === undefined) {
      // R1 unknown: only the split inside the branch can be shown
      return (
        <DealPreview title={t('branchPreviewTitle', { base })}>
          <ShareRow
            label={t('youKeep')}
            from={PREVIEW_BASE - shareOf(PREVIEW_BASE, current)}
            to={PREVIEW_BASE - shareOf(PREVIEW_BASE, next)}
            isYou
          />
          <ShareRow
            label={t('toTrader')}
            from={shareOf(PREVIEW_BASE, current)}
            to={shareOf(PREVIEW_BASE, next)}
          />
        </DealPreview>
      );
    }
    // Any preview would show money that nobody gets; NoR1Warning says so at the top of the page
    if (!receivedRate) return null;

    const before = splitPreview(receivedRate, current);
    const after = splitPreview(receivedRate, next);
    return (
      <DealPreview title={t('previewTitle', { base })}>
        <ShareRow label={t('youKeep')} from={before.agent} to={after.agent} isYou />
        <ShareRow label={t('toTrader')} from={before.trader} to={after.trader} />
      </DealPreview>
    );
  }

  return (
    <>
      {rate === null && <DealWarning>{t('noR2')}</DealWarning>}
      <DealRateForm
        t={t}
        currentRate={rate}
        draft={draft}
        presets={presets}
        renderPreview={renderPreview}
        savedText={(saved) => t('saved', { rate: formatPercent(saved) })}
        onSave={onSave}
      />
    </>
  );
}
