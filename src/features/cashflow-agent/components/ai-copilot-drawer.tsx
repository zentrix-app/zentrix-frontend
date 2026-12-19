'use client';

import { useTranslations } from 'next-intl';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle
} from '@/components/ui/dialog';
import type { CashflowChatMessage, CashflowPromptPreset } from '../types';
import { CashflowChatPanel } from './cashflow-chat-panel';

interface AiCopilotDrawerProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  messages: CashflowChatMessage[];
  suggestedPrompts: CashflowPromptPreset[];
  selectedBranchName?: string;
  isSending: boolean;
  onClearBranch: () => void;
  onResetChat: () => void;
  onSendMessage: (message: string) => void;
}

export function AiCopilotDrawer({
  open,
  onOpenChange,
  messages,
  suggestedPrompts,
  selectedBranchName,
  isSending,
  onClearBranch,
  onResetChat,
  onSendMessage
}: AiCopilotDrawerProps) {
  const t = useTranslations('cashflowAgent');

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className='border-z-card-line bg-z-surface top-0 right-0 bottom-0 left-auto flex h-dvh max-h-dvh w-full max-w-[500px] translate-x-0 translate-y-0 flex-col gap-0 rounded-none border-l p-0 sm:max-w-[500px] sm:rounded-l-[20px]'>
        <DialogHeader className='sr-only'>
          <DialogTitle>{t('chat.title')}</DialogTitle>
          <DialogDescription>{t('chat.emptyHint')}</DialogDescription>
        </DialogHeader>
        <CashflowChatPanel
          messages={messages}
          suggestedPrompts={suggestedPrompts}
          selectedBranchName={selectedBranchName}
          isSending={isSending}
          onClearBranch={onClearBranch}
          onResetChat={onResetChat}
          onSendMessage={onSendMessage}
        />
      </DialogContent>
    </Dialog>
  );
}
