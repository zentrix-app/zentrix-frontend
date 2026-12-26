import { detectIntent } from './chat-intent';
import { REPLY_BUILDERS } from './chat-replies';
import type { ReplyTranslator } from './chat-reply-format';
import { CashflowDataSource, ChatMessageRole } from './enums';
import type { CashflowBriefing, CashflowChatMessage } from './types';

/** Answers from the figures of the current briefing only, without the AI backend. */
export function synthesizeCashflowChatReply(params: {
  briefing: CashflowBriefing;
  message: string;
  t: ReplyTranslator;
  nowIso: string;
}): CashflowChatMessage {
  const { briefing, message, t, nowIso } = params;
  const intent = detectIntent(message, briefing.branches);

  return {
    id: `ai-reply-${Date.now()}`,
    role: ChatMessageRole.ASSISTANT,
    createdAt: nowIso,
    source: CashflowDataSource.LIVE_SYNTHESIS,
    ...REPLY_BUILDERS[intent](briefing, t, message)
  };
}
