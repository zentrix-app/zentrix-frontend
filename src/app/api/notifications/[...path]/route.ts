import { SERVICE_CONFIGS } from '@/lib/gateway/constants';
import { createProxyHandler, createRouteHandlers } from '@/lib/gateway/genericProxy';

const handler = createProxyHandler(SERVICE_CONFIGS.NOTIFICATIONS);
export const { GET, POST, PUT, PATCH, DELETE, OPTIONS } = createRouteHandlers(handler);
