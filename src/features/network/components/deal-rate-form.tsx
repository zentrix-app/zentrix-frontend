'use client';

import * as React from 'react';
import { toast } from 'sonner';
import { Icons } from '@/components/icons';
import { useAppForm } from '@/components/ui/tanstack-form';
import { ZButton, zFieldClass, zText } from '@/components/zentrix/primitives';
import { useActionErrorText } from '@/hooks/use-action-error-text';
import { formatPercent } from '@/lib/format-number';
import { cn } from '@/lib/utils';
import { parseRate } from '../format';

type DealTranslator = (key: string, values?: Record<string, string | number>) => string;

interface DealRateFormProps {
  // Translator of the deal's own namespace; R1 and R2 use the same keys
  t: DealTranslator;
  // Null when no deal is set yet
  currentRate: number | null;
  draft: number | null;
  // Unsaved text from an earlier mount; wins over `draft`
  typedText?: string;
  onTextChange?: (text: string) => void;
  presets: number[];
  previewTitle: string;
  // Rows for the current rate and the typed one
  renderPreview: (currentRate: number, nextRate: number) => React.ReactNode;
  note: string;
  savedText: (rate: number) => string;
  // Resolves once the backend stored the rate; rejects on failure
  onSave: (rate: number) => Promise<void>;
}

/** Sets the rate of an R1 or R2 deal and previews what each side gets. */
export function DealRateForm({
  t,
  currentRate,
  draft,
  typedText,
  onTextChange,
  presets,
  previewTitle,
  renderPreview,
  note,
  savedText,
  onSave
}: DealRateFormProps) {
  const actionErrorText = useActionErrorText();
  const inputId = React.useId();
  const current = currentRate ?? 0;

  const form = useAppForm({
    defaultValues: { rate: typedText ?? String(draft ?? currentRate ?? '') },
    listeners: {
      onChange: ({ formApi }) => onTextChange?.(formApi.state.values.rate)
    },
    onSubmit: async ({ value }) => {
      const rate = parseRate(value.rate);
      if (rate === null || rate === currentRate) return;
      try {
        await onSave(rate);
        toast.success(savedText(rate));
      } catch (error) {
        toast.error(t('saveFailed'), { description: actionErrorText(error) });
      }
    }
  });

  return (
    <form
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        e.stopPropagation();
        void form.handleSubmit();
      }}
      className='flex flex-col gap-[18px]'
    >
      <form.Subscribe
        selector={(state) => ({ text: state.values.rate, isSaving: state.isSubmitting })}
      >
        {({ text, isSaving }) => {
          const rate = parseRate(text);
          const canSave = rate !== null && rate !== currentRate && !isSaving;
          return (
            <>
              <div>
                <div className='flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1'>
                  <label className={cn(zText.label, 'm-0')} htmlFor={inputId}>
                    {t('label')}
                  </label>
                  <span className='text-z-muted text-[11px] whitespace-nowrap'>
                    {currentRate === null
                      ? t('none')
                      : t('current', { rate: formatPercent(currentRate) })}
                  </span>
                </div>
                <div className='relative mt-2'>
                  <form.AppField name='rate'>
                    {(field) => (
                      <input
                        id={inputId}
                        className={cn(
                          zFieldClass,
                          'num h-14 pr-11 text-[22px] pointer-coarse:text-[22px] font-bold'
                        )}
                        value={field.state.value}
                        inputMode='decimal'
                        autoComplete='off'
                        aria-invalid={rate === null}
                        onChange={(e) => field.handleChange(e.target.value)}
                      />
                    )}
                  </form.AppField>
                  <span className='text-z-muted pointer-events-none absolute top-[15px] right-4 text-[17px]'>
                    %
                  </span>
                </div>
                <div className='mt-2 flex gap-1.5'>
                  {presets.map((preset) => (
                    <ZButton
                      key={preset}
                      size='sm'
                      variant={rate === preset ? 'soft' : 'default'}
                      aria-pressed={rate === preset}
                      className='min-w-0 flex-1 px-0'
                      onClick={() => form.setFieldValue('rate', String(preset))}
                    >
                      {formatPercent(preset)}
                    </ZButton>
                  ))}
                </div>
              </div>
              <div className='border-z-line overflow-hidden rounded-[14px] border'>
                <div className='bg-z-sunken text-z-muted px-3.5 py-2.5 text-[11px]'>
                  {previewTitle}
                </div>
                {renderPreview(current, rate ?? current)}
              </div>
              <div className='text-z-muted flex gap-2 text-[11px]'>
                <Icons.zInfo size={14} className='shrink-0' />
                <span>{note}</span>
              </div>
              <div className='flex gap-2.5'>
                <ZButton
                  className='flex-1'
                  onClick={() => form.setFieldValue('rate', String(currentRate ?? ''))}
                >
                  {t('cancel')}
                </ZButton>
                <ZButton
                  type='submit'
                  variant='primary'
                  className='flex-[2]'
                  disabled={!canSave}
                  aria-busy={isSaving || undefined}
                >
                  {rate === null ? t('saveNoRate') : t('save', { rate: formatPercent(rate) })}
                </ZButton>
              </div>
            </>
          );
        }}
      </form.Subscribe>
    </form>
  );
}
