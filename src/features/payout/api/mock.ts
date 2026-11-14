export * from './fallback';
import { payoutFallbackAdapter } from './fallback';

export const getMockPayoutDetail = (id: string) => payoutFallbackAdapter.getPayoutStatus(id);
export const getMockRetryPayout = (id: string) => payoutFallbackAdapter.retryPayout(id);
