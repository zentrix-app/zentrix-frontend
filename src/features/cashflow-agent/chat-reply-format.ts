import { formatAmount } from '@/lib/format-number';
import { CashflowHealthStatus, ChatTone } from './enums';
import type { CashflowBriefing, CashflowChatMessage, ChatHighlight } from './types';

/** Translator of the `cashflowAgent.reply` namespace. */
export type ReplyTranslator = (key: string, values?: Record<string, string | number>) => string;

export type ReplyBuilder = (
  briefing: CashflowBriefing,
  t: ReplyTranslator,
  message: string
) => Pick<CashflowChatMessage, 'content' | 'highlights' | 'table'>;

export const HEALTH_TONE_MAP: Record<CashflowHealthStatus, ChatTone> = {
  [CashflowHealthStatus.HEALTHY]: ChatTone.UP,
  [CashflowHealthStatus.WATCH]: ChatTone.WARN,
  [CashflowHealthStatus.CRITICAL]: ChatTone.DOWN
};

export const money = (amount: number, currency: string) => `${formatAmount(amount)} ${currency}`;
export const highlight = (label: string, value: string, tone: ChatTone): ChatHighlight => ({
  label,
  value,
  tone
});

// Values for the `select` branches of a message
export const yesNo = (condition: boolean) => (condition ? 'yes' : 'no');

// Commission counts when it is earned; the held part is not received or withdrawable yet
export function withHeldNote(
  content: string,
  { heldBalance, currency }: CashflowBriefing['summary'],
  t: ReplyTranslator
): string {
  if (heldBalance <= 0) return content;
  return `${content} ${t('heldNote', { amount: money(heldBalance, currency) })}`;
}
