'use client';

import * as React from 'react';
import { useTranslations } from 'next-intl';
import { toast } from 'sonner';
import { Icons } from '@/components/icons';
import { ZButton, zFieldClass, zText } from '@/components/zentrix/primitives';
import { formatAmount } from '@/lib/format-number';
import { cn } from '@/lib/utils';
import { formatRate } from '../format';
import { parseRate } from '../format';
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

export function R2DealPanel({
  rate: currentRate,
  draft,
  presets,
  traderCount,
  onSave
}: R2DealPanelProps) {
  const t = useTranslations('network.branch.r2');
  const inputId = React.useId();
  const [value, setValue] = React.useState(String(draft ?? currentRate ?? ''));
  const [saving, setSaving] = React.useState(false);

  const rate = parseRate(value);
  const current = currentRate ?? 0;
  const next = rate ?? current;
  const traderFrom = Math.round(PREVIEW_BASE * current) / 100;
  const traderTo = Math.round(PREVIEW_BASE * next) / 100;
  const canSave = rate !== null && rate !== currentRate && !saving;

  async function handleSave(): Promise<void> {
    if (rate === null) return;
    setSaving(true);
    try {
      await onSave(rate);
      toast.success(t('saved', { rate: formatRate(rate), count: traderCount }));
    } catch {
      toast.error(t('saveFailed'));
    } finally {
      setSaving(false);
    }
  }

  return (
    <>
      <div>
        <div className='flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1'>
          <label className={cn(zText.label, 'm-0')} htmlFor={inputId}>
            {t('label')}
          </label>
          <span className='text-z-muted text-[11px] whitespace-nowrap'>
            {currentRate === null ? t('none') : t('current', { rate: formatRate(currentRate) })}
          </span>
        </div>
        <div className='relative mt-2'>
          <input
            id={inputId}
            className={cn(
              zFieldClass,
              'num h-14 pr-11 text-[22px] pointer-coarse:text-[22px] font-bold'
            )}
            value={value}
            inputMode='decimal'
            aria-invalid={rate === null}
            onChange={(e) => setValue(e.target.value)}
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
                onClick={() => setValue(String(preset))}
              >
                {formatRate(preset)}
              </ZButton>
            );
          })}
        </div>
      </div>
      <div className='border-z-line overflow-hidden rounded-[14px] border'>
        <div className='bg-z-sunken text-z-muted px-3.5 py-2.5 text-[11px]'>
          {t('previewTitle', { base: formatAmount(PREVIEW_BASE, 0) })}
        </div>
        <ShareRow label={t('traderReceives')} from={traderFrom} to={traderTo} />
        <ShareRow
          label={t('youKeep')}
          from={PREVIEW_BASE - traderFrom}
          to={PREVIEW_BASE - traderTo}
        />
      </div>
      <div className='text-z-muted flex gap-2 text-[11px]'>
        <Icons.zInfo size={14} className='shrink-0' />
        <span>{t('note', { count: traderCount })}</span>
      </div>
      <div className='flex gap-2.5'>
        <ZButton className='flex-1' onClick={() => setValue(String(currentRate ?? ''))}>
          {t('cancel')}
        </ZButton>
        <ZButton
          variant='primary'
          className='flex-[2]'
          disabled={!canSave}
          aria-busy={saving || undefined}
          onClick={() => void handleSave()}
        >
          {rate === null ? t('saveNoRate') : t('save', { rate: formatRate(rate) })}
        </ZButton>
      </div>
    </>
  );
}
