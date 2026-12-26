import { createTranslator } from 'next-intl';
import type { ReplyTranslator } from '@/features/cashflow-agent/chat-reply-format';
import en from '@/locales/en/cashflowAgent.json';
import vi from '@/locales/vi/cashflowAgent.json';

const MESSAGES = { en, vi };

/** The app's own reply texts; a missing key or value throws instead of showing the key. */
export function replyTranslator(locale: keyof typeof MESSAGES): ReplyTranslator {
  const translate = createTranslator({
    locale,
    messages: MESSAGES[locale],
    onError: (error) => {
      throw error;
    }
  });
  return (key, values) =>
    translate(`cashflowAgent.reply.${key}` as Parameters<typeof translate>[0], values);
}
