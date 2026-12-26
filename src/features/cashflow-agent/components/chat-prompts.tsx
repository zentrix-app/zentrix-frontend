import { useTranslations } from 'next-intl';
import { Icons } from '@/components/icons';
import { TOUCH_TARGET } from '@/lib/touch-target';
import { cn } from '@/lib/utils';
import type { CashflowPromptPreset } from '../types';

interface ChatPromptsProps {
  presets: CashflowPromptPreset[];
  isSending: boolean;
  onSend: (prompt: string) => void;
}

function usePresetTexts(presets: CashflowPromptPreset[]) {
  const t = useTranslations('cashflowAgent');
  return presets.map((preset) => ({
    id: preset.id,
    label: preset.customLabel ?? t(preset.labelKey),
    prompt: preset.customPrompt ?? t(preset.promptKey)
  }));
}

/** What an empty chat shows: a short intro and the prompts as a list. */
export function ChatIntro({ presets, isSending, onSend }: ChatPromptsProps) {
  const t = useTranslations('cashflowAgent.chat');
  const prompts = usePresetTexts(presets);
  return (
    <div className='flex flex-1 flex-col justify-between gap-4'>
      <div className='border-z-line-soft bg-z-sunken flex flex-col gap-2 rounded-2xl border p-4'>
        <div className='flex items-center gap-2 text-[13px] font-semibold'>
          <Icons.sparkles size={15} className='text-z-primary' />
          <span>{t('readyTitle')}</span>
        </div>
        <p className='text-z-muted m-0 text-[12.5px] leading-relaxed'>{t('emptyHint')}</p>
      </div>

      <div className='flex flex-col gap-2'>
        <span className='text-z-muted text-[11px] font-semibold tracking-[0.04em] uppercase'>
          {t('quickPromptsTitle')}
        </span>
        {prompts.map(({ id, label, prompt }) => (
          <button
            key={id}
            type='button'
            disabled={isSending}
            onClick={() => onSend(prompt)}
            className='border-z-line bg-z-sunken hover:border-z-primary-line hover:bg-z-hover flex cursor-pointer items-center justify-between gap-3 rounded-xl border px-3.5 py-2.5 text-left transition-colors disabled:opacity-50'
          >
            <div className='flex min-w-0 items-center gap-2.5'>
              <Icons.sparkles size={14} className='text-z-primary shrink-0' />
              <div className='min-w-0'>
                <div className='text-z-fg text-[13px] font-medium'>{label}</div>
                <div className='text-z-muted truncate text-[11.5px]'>{prompt}</div>
              </div>
            </div>
            <Icons.zChevronRight size={14} className='text-z-muted shrink-0' />
          </button>
        ))}
      </div>
    </div>
  );
}

/** The same prompts as chips, above the input of a running chat. */
export function ChatPromptChips({ presets, isSending, onSend }: ChatPromptsProps) {
  const prompts = usePresetTexts(presets);
  return (
    <div className='flex gap-1.5 overflow-x-auto pb-0.5'>
      {prompts.map(({ id, label, prompt }) => (
        <button
          key={id}
          type='button'
          disabled={isSending}
          onClick={() => onSend(prompt)}
          className={cn(
            TOUCH_TARGET,
            'border-z-line bg-z-sunken text-z-text2 hover:border-z-primary-line hover:text-z-fg shrink-0 cursor-pointer rounded-full border px-2.5 py-1 text-[11.5px] font-medium transition-colors disabled:opacity-50'
          )}
        >
          {label}
        </button>
      ))}
    </div>
  );
}
