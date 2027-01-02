'use client';

import { useTranslations } from 'next-intl';
import { formatAmount, formatPercent } from '@/lib/format-number';
import type { F1Agent } from '../types';
import { shareOf } from '../format';
import { DealRateForm } from './deal-rate-form';
import type { RateDrafts } from './rate-drafts';
import { ShareRow } from './share-row';

// Preview base: every 1,000 USD of rebate to share from the branch
const PREVIEW_BASE = 1000;

interface R1DealPanelProps {
  agent: F1Agent;
  presets: number[];
  drafts: RateDrafts;
  // Resolves once the backend stored the rate; rejects on failure
  onSave: (agentId: string, rate: number) => Promise<void>;
}

export function R1DealPanel({ agent, presets, drafts, onSave }: R1DealPanelProps) {
  const t = useTranslations('network.r1');

  return (
    <DealRateForm
      t={t}
      currentRate={agent.r1}
      draft={agent.draftR1 ?? null}
      typedText={drafts.read(agent.id)}
      onTextChange={(text) => drafts.write(agent.id, text, agent.r1)}
      presets={presets}
      previewTitle={t('previewTitle', {
        base: formatAmount(PREVIEW_BASE, 0),
        name: agent.shortName
      })}
      renderPreview={(current, next) => (
        <>
          <ShareRow
            label={t('youKeep')}
            from={PREVIEW_BASE - shareOf(PREVIEW_BASE, current)}
            to={PREVIEW_BASE - shareOf(PREVIEW_BASE, next)}
          />
          <ShareRow
            label={t('branchReceives', { name: agent.shortName })}
            from={shareOf(PREVIEW_BASE, current)}
            to={shareOf(PREVIEW_BASE, next)}
          />
        </>
      )}
      note={t('note')}
      savedText={(rate) => t('saved', { rate: formatPercent(rate), name: agent.name })}
      onSave={(rate) => onSave(agent.id, rate)}
    />
  );
}
