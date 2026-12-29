import { createTranslator } from 'next-intl';
import network from '@/locales/vi/network.json';

/** The app's own Vietnamese texts; a missing key or value throws instead of showing the key. */
export function viTranslator(namespace: string) {
  return createTranslator({
    locale: 'vi',
    messages: network,
    namespace: namespace as 'network',
    onError: (error) => {
      throw error;
    }
  });
}
