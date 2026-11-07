import { SERVICE_CONFIGS } from '@/lib/gateway/constants';
import { createProxyHandler, createRouteHandlers } from '@/lib/gateway/generic-proxy';

const handler = createProxyHandler(SERVICE_CONFIGS.WALLET);
export const { GET, POST, PUT, PATCH, DELETE, OPTIONS } = createRouteHandlers(handler);
