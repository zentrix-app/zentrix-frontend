'use client';

import * as React from 'react';
import { useTranslations } from 'next-intl';
import { Icons } from '@/components/icons';
import {
  ZButton,
  ZIconTile,
  ZPill,
  ZTable,
  ZTd,
  ZTh,
  zFieldClass
} from '@/components/zentrix/primitives';
import { cn } from '@/lib/utils';
import { ChatMessageRole } from '../enums';
import type { CashflowChatMessage, CashflowPromptPreset } from '../types';
import { TOUCH_TARGET } from '@/lib/touch-target';

interface CashflowChatPanelProps {
  messages: CashflowChatMessage[];
  suggestedPrompts: CashflowPromptPreset[];
  selectedBranchName?: string;
  isSending: boolean;
  onClearBranch: () => void;
  onResetChat: () => void;
  onSendMessage: (message: string) => void;
}

export function CashflowChatPanel({
  messages,
  suggestedPrompts,
  selectedBranchName,
  isSending,
  onClearBranch,
  onResetChat,
  onSendMessage
}: CashflowChatPanelProps) {
  const t = useTranslations('cashflowAgent');
  const [draft, setDraft] = React.useState('');
  const endRef = React.useRef<HTMLDivElement>(null);

  React.useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }, [messages.length, isSending]);

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const trimmed = draft.trim();
    if (!trimmed || isSending) return;
    setDraft('');
    onSendMessage(trimmed);
  }

  return (
    <div className='flex min-h-0 flex-1 flex-col'>
      <div className='border-z-line-soft flex flex-wrap items-center justify-between gap-2 border-b py-4 pr-12 pl-5'>
        <div className='inline-flex items-center gap-2.5'>
          <ZIconTile tone='info' size='sm'>
            <Icons.zAiAgent size={16} />
          </ZIconTile>
          <span className='text-[15px] font-semibold'>{t('chat.title')}</span>
        </div>
        <div className='flex items-center gap-2'>
          {selectedBranchName && (
            <button
              type='button'
              onClick={onClearBranch}
              className={cn(
                TOUCH_TARGET,
                'border-z-primary-line bg-z-primary-softer text-z-primary-text inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11.5px] font-medium'
              )}
            >
              <span className='max-w-[120px] truncate'>
                {t('chat.branchFocus', { name: selectedBranchName })}
              </span>
              <Icons.close size={12} />
            </button>
          )}
          {messages.length > 0 && (
            <button
              type='button'
              onClick={onResetChat}
              aria-label={t('chat.reset')}
              className={cn(
                TOUCH_TARGET,
                'border-z-line bg-z-sunken text-z-muted hover:text-z-fg inline-flex h-7 cursor-pointer items-center gap-1 rounded-lg border px-2 text-[11.5px] font-medium'
              )}
            >
              <Icons.zUndo size={12} />
              {t('chat.reset')}
            </button>
          )}
        </div>
      </div>

      <div className='flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto px-5 py-4'>
        {messages.length === 0 ? (
          <div className='flex flex-1 flex-col justify-between gap-4'>
            <div className='border-z-line-soft bg-z-sunken flex flex-col gap-2 rounded-2xl border p-4'>
              <div className='flex items-center gap-2 text-[13px] font-semibold'>
                <Icons.sparkles size={15} className='text-z-primary' />
                <span>{t('chat.readyTitle')}</span>
              </div>
              <p className='text-z-muted m-0 text-[12.5px] leading-relaxed'>
                {t('chat.emptyHint')}
              </p>
            </div>

            <div className='flex flex-col gap-2'>
              <span className='text-z-muted text-[11px] font-semibold tracking-[0.04em] uppercase'>
                {t('chat.quickPromptsTitle')}
              </span>
              {suggestedPrompts.map((preset) => {
                const label = preset.customLabel ?? t(preset.labelKey);
                const prompt = preset.customPrompt ?? t(preset.promptKey);
                return (
                  <button
                    key={preset.id}
                    type='button'
                    disabled={isSending}
                    onClick={() => onSendMessage(prompt)}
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
                );
              })}
            </div>
          </div>
        ) : (
          <>
            {messages.map((msg) => {
              const isUser = msg.role === ChatMessageRole.USER;
              return (
                <div
                  key={msg.id}
                  className={cn('flex flex-col gap-2', isUser ? 'items-end' : 'items-start')}
                >
                  <div
                    className={cn(
                      'max-w-[92%] rounded-2xl px-3.5 py-2.5 text-[13px] leading-relaxed',
                      isUser
                        ? 'bg-z-primary text-z-on-primary font-medium'
                        : 'border-z-line bg-z-sunken text-z-fg border'
                    )}
                  >
                    <p className='m-0 whitespace-pre-line'>{msg.content}</p>

                    {!isUser && msg.highlights && msg.highlights.length > 0 && (
                      <div className='mt-2.5 flex flex-wrap gap-1.5'>
                        {msg.highlights.map((h) => (
                          <ZPill key={`${msg.id}-${h.label}`} tone={h.tone}>
                            <span>{h.label}:</span>
                            <span className='num font-bold'>{h.value}</span>
                          </ZPill>
                        ))}
                      </div>
                    )}

                    {!isUser && msg.table && msg.table.rows.length > 0 && (
                      <div className='border-z-line-soft bg-z-surface mt-2.5 overflow-hidden rounded-xl border'>
                        <div className='bg-z-sunken text-z-muted px-3 py-1.5 text-[11px] font-semibold uppercase'>
                          {msg.table.title}
                        </div>
                        <ZTable>
                          <thead>
                            <tr>
                              {msg.table.columns.map((col) => (
                                <ZTh key={col} className='first:pl-3 last:pr-3'>
                                  {col}
                                </ZTh>
                              ))}
                            </tr>
                          </thead>
                          <tbody>
                            {msg.table.rows.map((row, idx) => (
                              <tr key={`${msg.id}-row-${idx}`}>
                                {row.cells.map((cell, cIdx) => (
                                  <ZTd
                                    key={`${msg.id}-cell-${idx}-${cIdx}`}
                                    className='py-2.5 text-[12px] first:pl-3 last:pr-3'
                                  >
                                    {cell}
                                  </ZTd>
                                ))}
                              </tr>
                            ))}
                          </tbody>
                        </ZTable>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
            {isSending && (
              <div className='text-z-muted inline-flex items-center gap-2 text-[12.5px]'>
                <Icons.spinner size={14} className='animate-spin' />
                <span>{t('chat.thinking')}</span>
              </div>
            )}
          </>
        )}
        <div ref={endRef} />
      </div>

      <div className='border-z-line-soft bg-z-surface flex flex-col gap-2.5 border-t px-5 py-3.5'>
        {messages.length > 0 && (
          <div className='flex gap-1.5 overflow-x-auto pb-0.5'>
            {suggestedPrompts.map((preset) => {
              const label = preset.customLabel ?? t(preset.labelKey);
              const prompt = preset.customPrompt ?? t(preset.promptKey);
              return (
                <button
                  key={preset.id}
                  type='button'
                  disabled={isSending}
                  onClick={() => onSendMessage(prompt)}
                  className={cn(
                    TOUCH_TARGET,
                    'border-z-line bg-z-sunken text-z-text2 hover:border-z-primary-line hover:text-z-fg shrink-0 cursor-pointer rounded-full border px-2.5 py-1 text-[11.5px] font-medium transition-colors disabled:opacity-50'
                  )}
                >
                  {label}
                </button>
              );
            })}
          </div>
        )}
        <form onSubmit={handleSubmit} className='flex gap-2'>
          <input
            type='text'
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            placeholder={t('chat.placeholder')}
            aria-label={t('chat.placeholder')}
            disabled={isSending}
            className={cn(zFieldClass, 'h-10 flex-1 text-[13.5px]')}
          />
          <ZButton
            type='submit'
            variant='primary'
            size='md'
            aria-label={t('chat.send')}
            disabled={isSending || !draft.trim()}
            className='h-10 shrink-0 px-4'
          >
            {isSending ? (
              <Icons.spinner size={15} className='animate-spin' />
            ) : (
              <Icons.zSend size={15} />
            )}
          </ZButton>
        </form>
      </div>
    </div>
  );
}
