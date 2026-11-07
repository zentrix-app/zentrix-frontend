export interface ServiceConfig {
  name: string;
  baseUrl: string;
  prefix?: string;
  apiKeyHeader?: string;
  apiKey?: string;
}

const DEFAULT_BACKEND_URL = process.env.BACKEND_API_URL ?? 'http://localhost:3001';

export const SERVICE_CONFIGS: Record<string, ServiceConfig> = {
  DEFAULT: {
    name: 'Default Fallback Service',
    baseUrl: DEFAULT_BACKEND_URL,
    prefix: '/api/v1'
  },
  AUTH: {
    name: 'Auth & User Service',
    baseUrl: process.env.AUTH_SERVICE_URL ?? DEFAULT_BACKEND_URL,
    prefix: '/api/v1/auth',
    apiKeyHeader: 'X-Auth-API-Key',
    apiKey: process.env.AUTH_SERVICE_API_KEY
  },
  AFFILIATE: {
    name: 'Affiliate Network Service',
    baseUrl: process.env.AFFILIATE_SERVICE_URL ?? DEFAULT_BACKEND_URL,
    prefix: '/api/v1/affiliate',
    apiKeyHeader: 'X-Affiliate-API-Key',
    apiKey: process.env.AFFILIATE_SERVICE_API_KEY
  },
  ANALYTICS: {
    name: 'Analytics & Reporting Service',
    baseUrl: process.env.ANALYTICS_SERVICE_URL ?? DEFAULT_BACKEND_URL,
    prefix: '/api/v1/analytics',
    apiKeyHeader: 'X-Analytics-API-Key',
    apiKey: process.env.ANALYTICS_SERVICE_API_KEY
  },
  BROKER: {
    name: 'Broker & Exchange Management Service',
    baseUrl: process.env.BROKER_SERVICE_URL ?? DEFAULT_BACKEND_URL,
    prefix: '/api/v1/broker',
    apiKeyHeader: 'X-Broker-API-Key',
    apiKey: process.env.BROKER_SERVICE_API_KEY
  },
  WALLET: {
    name: 'Wallet & Payout-Wallet Service',
    baseUrl: process.env.WALLET_SERVICE_URL ?? DEFAULT_BACKEND_URL,
    prefix: '/api/v1/wallet',
    apiKeyHeader: 'X-Wallet-API-Key',
    apiKey: process.env.WALLET_SERVICE_API_KEY
  },
  PAYOUT: {
    name: 'EVM Payout Service',
    baseUrl: process.env.PAYOUT_SERVICE_URL ?? DEFAULT_BACKEND_URL,
    prefix: '/api/v1/payouts',
    apiKeyHeader: 'X-Payout-API-Key',
    apiKey: process.env.PAYOUT_SERVICE_API_KEY
  },
  NOTIFICATIONS: {
    name: 'Notifications & Alerts Service',
    baseUrl: process.env.NOTIFICATIONS_SERVICE_URL ?? DEFAULT_BACKEND_URL,
    prefix: '/api/v1/notifications',
    apiKeyHeader: 'X-Notifications-API-Key',
    apiKey: process.env.NOTIFICATIONS_SERVICE_API_KEY
  },
  STREAM: {
    name: 'Real-time Event Stream Service',
    baseUrl: process.env.STREAM_SERVICE_URL ?? DEFAULT_BACKEND_URL,
    prefix: '/api/v1/stream',
    apiKeyHeader: 'X-Stream-API-Key',
    apiKey: process.env.STREAM_SERVICE_API_KEY
  }
};
