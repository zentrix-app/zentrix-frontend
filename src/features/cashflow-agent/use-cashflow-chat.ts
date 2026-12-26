import * as React from 'react';
import { useTranslations } from 'next-intl';
import { toast } from 'sonner';
import { useAppAuth } from '@/lib/auth';
import type { PersonaTier } from '@/lib/view-persona';
import { cashflowErrorKind } from './errors';
import { ChatMessageRole, type CashflowPeriod } from './enums';
import { useCashflowChatMutation } from './queries';
import type { CashflowBriefing, CashflowChatMessage } from './types';

interface ChatBranch {
  id: string;
  name: string;
}

interface CashflowChatInput {
  // Undefined until the briefing the answers are based on has loaded
  briefing: CashflowBriefing | undefined;
  tier: PersonaTier;
  period: CashflowPeriod;
  locale: string;
}

/** The chat drawer: its messages, the branch in focus and sending. */
export function useCashflowChat({ briefing, tier, period, locale }: CashflowChatInput) {
  const t = useTranslations('cashflowAgent.chat');
  const { user } = useAppAuth();
  const chatMutation = useCashflowChatMutation();
  const [isOpen, setIsOpen] = React.useState(false);
  const [messages, setMessages] = React.useState<CashflowChatMessage[]>([]);
  const [branch, setBranch] = React.useState<ChatBranch | null>(null);

  function send(text: string, branchId = branch?.id): void {
    if (!briefing || !user?.tenantId || !user?.tenantUserId) return;

    const question: CashflowChatMessage = {
      id: `user-${Date.now()}`,
      role: ChatMessageRole.USER,
      content: text,
      createdAt: new Date().toISOString()
    };
    const nextMessages = [...messages, question];
    setMessages(nextMessages);

    chatMutation.mutate(
      {
        tenantId: user.tenantId,
        tenantUserId: user.tenantUserId,
        tier,
        period,
        locale,
        message: text,
        branchId,
        briefing,
        history: nextMessages.map(({ role, content }) => ({ role, content }))
      },
      {
        onSuccess: (reply) => setMessages((prev) => [...prev, reply]),
        onError: (error) => toast.error(t(`errorToasts.${cashflowErrorKind(error)}`))
      }
    );
  }

  /** Opens the drawer with a question, optionally about one branch. */
  function ask(prompt: string, about?: ChatBranch): void {
    if (about) setBranch({ id: about.id, name: about.name });
    setIsOpen(true);
    send(prompt, about?.id);
  }

  return {
    isOpen,
    setIsOpen,
    messages,
    branchName: branch?.name,
    isSending: chatMutation.isPending,
    send,
    ask,
    clearBranch: () => setBranch(null),
    reset: () => setMessages([])
  };
}
