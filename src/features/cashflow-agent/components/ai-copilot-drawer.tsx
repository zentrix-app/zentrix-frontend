'use client';

import { useTranslations } from 'next-intl';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogPlacement,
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
      <DialogContent
        placement={DialogPlacement.RIGHT}
        className='border-z-card-line bg-z-surface max-w-[500px] sm:rounded-l-[20px]'
      >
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
