import { createProxyHandler, createRouteHandlers } from '@/lib/gateway/genericProxy';

const defaultHandler = createProxyHandler({
  name: 'Default Fallback Service',
  baseUrl: process.env.BACKEND_API_URL ?? 'http://localhost:3001',
  prefix: '/api/v1'
});

export const { GET, POST, PUT, PATCH, DELETE, OPTIONS } = createRouteHandlers(defaultHandler);
