'use client';

import * as React from 'react';
import { useTranslations } from 'next-intl';
import { Icons } from '@/components/icons';
import type { CashflowChatMessage, CashflowPromptPreset } from '../types';
import { ChatComposer } from './chat-composer';
import { ChatHeader } from './chat-header';
import { ChatMessage } from './chat-message';
import { ChatIntro, ChatPromptChips } from './chat-prompts';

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
  const t = useTranslations('cashflowAgent.chat');
  const endRef = React.useRef<HTMLDivElement>(null);
  const hasMessages = messages.length > 0;
  const prompts = { presets: suggestedPrompts, isSending, onSend: onSendMessage };

  React.useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }, [messages.length, isSending]);

  return (
    <div className='flex min-h-0 flex-1 flex-col'>
      <ChatHeader
        selectedBranchName={selectedBranchName}
        canReset={hasMessages}
        onClearBranch={onClearBranch}
        onReset={onResetChat}
      />

      <div className='flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto px-5 py-4'>
        {hasMessages ? (
          <>
            {messages.map((message) => (
              <ChatMessage key={message.id} message={message} />
            ))}
            {isSending && (
              <div className='text-z-muted inline-flex items-center gap-2 text-[12.5px]'>
                <Icons.spinner size={14} className='animate-spin' />
                <span>{t('thinking')}</span>
              </div>
            )}
          </>
        ) : (
          <ChatIntro {...prompts} />
        )}
        <div ref={endRef} />
      </div>

      <div className='border-z-line-soft bg-z-surface flex flex-col gap-2.5 border-t px-5 py-3.5'>
        {hasMessages && <ChatPromptChips {...prompts} />}
        <ChatComposer isSending={isSending} onSend={onSendMessage} />
      </div>
    </div>
  );
}
