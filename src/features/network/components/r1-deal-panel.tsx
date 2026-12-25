'use client';

import * as React from 'react';
import { useTranslations } from 'next-intl';
import { toast } from 'sonner';
import { Icons } from '@/components/icons';
import { ZButton, zFieldClass, zText } from '@/components/zentrix/primitives';
import { formatAmount, formatPercent } from '@/lib/format-number';
import { cn } from '@/lib/utils';
import type { F1Agent } from '../types';
import { parseRate } from '../format';
import { ShareRow } from './share-row';

// Preview base: every 1,000 USD the exchange pays the branch
const PREVIEW_BASE = 1000;

interface R1DealPanelProps {
  agent: F1Agent;
  presets: number[];
  // Resolves once the backend stored the rate; rejects on failure
  onSave: (agentId: string, rate: number) => Promise<void>;
}

export function R1DealPanel({ agent, presets, onSave }: R1DealPanelProps) {
  const t = useTranslations('network.r1');
  const inputId = React.useId();
  const [draft, setDraft] = React.useState(String(agent.draftR1 ?? agent.r1 ?? ''));
  const [saving, setSaving] = React.useState(false);

  const rate = parseRate(draft);
  const current = agent.r1 ?? 0;
  const next = rate ?? current;
  const agentFrom = Math.round(PREVIEW_BASE * current) / 100;
  const agentTo = Math.round(PREVIEW_BASE * next) / 100;
  const canSave = rate !== null && rate !== agent.r1 && !saving;

  async function handleSave(): Promise<void> {
    if (rate === null) return;
    setSaving(true);
    try {
      await onSave(agent.id, rate);
      toast.success(t('saved', { rate: formatPercent(rate), name: agent.name }));
    } catch {
      toast.error(t('saveFailed'));
    } finally {
      setSaving(false);
    }
  }

  return (
    <>
      <div>
        <div className='flex items-baseline justify-between'>
          <label className={cn(zText.label, 'm-0')} htmlFor={inputId}>
            {t('label')}
          </label>
          <span className='text-z-muted text-[11px]'>
            {agent.r1 === null ? t('none') : t('current', { rate: formatPercent(agent.r1) })}
          </span>
        </div>
        <div className='relative mt-2'>
          <input
            id={inputId}
            className={cn(
              zFieldClass,
              'num h-14 pr-11 text-[22px] pointer-coarse:text-[22px] font-bold'
            )}
            value={draft}
            inputMode='decimal'
            aria-invalid={rate === null}
            onChange={(e) => setDraft(e.target.value)}
          />
          <span className='text-z-muted pointer-events-none absolute top-[15px] right-4 text-[17px]'>
            %
          </span>
        </div>
        <div className='mt-2 flex gap-1.5'>
          {presets.map((preset) => {
            const on = rate === preset;
            return (
              <ZButton
                key={preset}
                size='sm'
                variant={on ? 'soft' : 'default'}
                aria-pressed={on}
                className='flex-1'
                onClick={() => setDraft(String(preset))}
              >
                {formatPercent(preset)}
              </ZButton>
            );
          })}
        </div>
      </div>
      <div className='border-z-line overflow-hidden rounded-[14px] border'>
        <div className='bg-z-sunken text-z-muted px-3.5 py-2.5 text-[11px]'>
          {t('previewTitle', {
            base: formatAmount(PREVIEW_BASE, 0),
            name: agent.shortName
          })}
        </div>
        <ShareRow
          label={t('youKeep')}
          from={PREVIEW_BASE - agentFrom}
          to={PREVIEW_BASE - agentTo}
        />
        <ShareRow
          label={t('agentReceives', { name: agent.shortName })}
          from={agentFrom}
          to={agentTo}
        />
      </div>
      <div className='text-z-muted flex gap-2 text-[11px]'>
        <Icons.zInfo size={14} className='shrink-0' />
        <span>{t('note', { name: agent.shortName })}</span>
      </div>
      <div className='flex gap-2.5'>
        <ZButton className='flex-1' onClick={() => setDraft(String(agent.r1 ?? ''))}>
          {t('cancel')}
        </ZButton>
        <ZButton
          variant='primary'
          className='flex-[2]'
          disabled={!canSave}
          aria-busy={saving || undefined}
          onClick={() => void handleSave()}
        >
          {rate === null ? t('saveNoRate') : t('save', { rate: formatPercent(rate) })}
        </ZButton>
      </div>
    </>
  );
}
