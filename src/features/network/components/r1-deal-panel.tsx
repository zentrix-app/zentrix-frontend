'use client';

import { useTranslations } from 'next-intl';
import { formatAmount, formatPercent } from '@/lib/format-number';
import type { F1Agent } from '../types';
import { formatShare } from '../format';
import { PREVIEW_BASE, splitPreview } from '../split';
import { DealPreview, DealWarning } from './deal-preview';
import { DealRateForm } from './deal-rate-form';
import type { RateDrafts } from './rate-drafts';
import { ShareRow } from './share-row';

interface R1DealPanelProps {
  agent: F1Agent;
  presets: number[];
  drafts: RateDrafts;
  // Resolves once the backend stored the rate; rejects on failure
  onSave: (agentId: string, rate: number) => Promise<void>;
}

/** Names who gets nothing because a rate is missing; without an R1 the R2 does not matter. */
function missingRateKey({ r1, r2 }: F1Agent): 'noR1' | 'noR2' | null {
  if (r1 === null) return 'noR1';
  return r2 === null ? 'noR2' : null;
}

export function R1DealPanel({ agent, presets, drafts, onSave }: R1DealPanelProps) {
  const t = useTranslations('network.r1');
  const base = formatAmount(PREVIEW_BASE, 0);
  const name = agent.shortName;
  const missing = missingRateKey(agent);

  function renderPreview(current: number, next: number) {
    // Without an R2 deal the traders really get 0
    const before = splitPreview(current, agent.r2 ?? 0);
    const after = splitPreview(next, agent.r2 ?? 0);
    return (
      <>
        <DealPreview title={t('previewTitle', { base })}>
          <ShareRow label={t('youKeep')} from={before.master} to={after.master} isYou />
          <ShareRow label={t('agentKeeps', { name })} from={before.agent} to={after.agent} />
          <ShareRow label={t('traderGets')} from={before.trader} to={after.trader} />
        </DealPreview>
        {after.trader < before.trader && (
          <DealWarning>
            {t('tradersLose', {
              name,
              base,
              from: formatShare(before.trader),
              to: formatShare(after.trader)
            })}
          </DealWarning>
        )}
      </>
    );
  }

  return (
    <>
      {missing && <DealWarning>{t(missing, { name })}</DealWarning>}
      <DealRateForm
        t={t}
        currentRate={agent.r1}
        draft={agent.draftR1 ?? null}
        typedText={drafts.read(agent.id)}
        onTextChange={(text) => drafts.write(agent.id, text, agent.r1)}
        presets={presets}
        renderPreview={renderPreview}
        savedText={(rate) => t('saved', { rate: formatPercent(rate), name: agent.name })}
        onSave={(rate) => onSave(agent.id, rate)}
      />
    </>
  );
}
