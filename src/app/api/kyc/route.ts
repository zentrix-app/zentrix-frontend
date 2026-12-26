import { SERVICE_CONFIGS } from '@/lib/gateway/constants';
import { createProxyHandler } from '@/lib/gateway/generic-proxy';

const handler = createProxyHandler(SERVICE_CONFIGS.KYC);
export { handler as GET, handler as POST };
