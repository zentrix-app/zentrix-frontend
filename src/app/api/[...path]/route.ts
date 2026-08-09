import { SERVICE_CONFIGS } from '@/lib/gateway/constants';
import { createProxyHandler, createRouteHandlers } from '@/lib/gateway/genericProxy';

const defaultHandler = createProxyHandler(SERVICE_CONFIGS.DEFAULT);

export const { GET, POST, PUT, PATCH, DELETE, OPTIONS } = createRouteHandlers(defaultHandler);
