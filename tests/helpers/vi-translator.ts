import { createTranslator } from 'next-intl';
import exchange from '@/locales/vi/exchange.json';
import network from '@/locales/vi/network.json';

const MESSAGES = { ...network, ...exchange };

/** The app's own Vietnamese texts; a missing key or value throws instead of showing the key. */
export function viTranslator(namespace: string) {
  return createTranslator({
    locale: 'vi',
    messages: MESSAGES,
    namespace: namespace as 'network',
    onError: (error) => {
      throw error;
    }
  });
}
