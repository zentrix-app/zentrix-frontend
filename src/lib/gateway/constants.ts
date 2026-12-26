export interface ServiceConfig {
  name: string;
  baseUrl: string;
  prefix?: string;
  apiKeyHeader?: string;
  apiKey?: string;
  /** Marks path segments holding an id chosen by the broker, which may contain more characters. */
  isBrokerId?: (path: string[], index: number) => boolean;
}

// Ticket positions in trades/:ticket and trades/:tenantId/:tenantUserId/:ticket
const TICKET_POSITIONS: ReadonlySet<number> = new Set([1, 3]);

// `||`, not `??`: .env.example ships these variables as empty strings, which mean "not set"
const DEFAULT_BACKEND_URL = process.env.BACKEND_API_URL || 'http://localhost:8080';

export const SERVICE_CONFIGS: Record<string, ServiceConfig> = {
  AUTH: {
    name: 'Auth & User Service',
    baseUrl: process.env.AUTH_SERVICE_URL || DEFAULT_BACKEND_URL,
    prefix: '/api/v1/auth',
    apiKeyHeader: 'X-Auth-API-Key',
    apiKey: process.env.AUTH_SERVICE_API_KEY
  },
  ANALYTICS: {
    name: 'Analytics & Reporting Service',
    baseUrl: process.env.ANALYTICS_SERVICE_URL || DEFAULT_BACKEND_URL,
    prefix: '/api/v1/analytics',
    apiKeyHeader: 'X-Analytics-API-Key',
    apiKey: process.env.ANALYTICS_SERVICE_API_KEY
  },
  WALLET: {
    name: 'Wallet & Payout-Wallet Service',
    baseUrl: process.env.WALLET_SERVICE_URL || DEFAULT_BACKEND_URL,
    prefix: '/api/v1/wallet',
    apiKeyHeader: 'X-Wallet-API-Key',
    apiKey: process.env.WALLET_SERVICE_API_KEY,
    isBrokerId: (path, index) =>
      path[0] === 'trades' && index === path.length - 1 && TICKET_POSITIONS.has(index)
  },
  PAYOUT: {
    name: 'EVM Payout Service',
    baseUrl: process.env.PAYOUT_SERVICE_URL || DEFAULT_BACKEND_URL,
    prefix: '/api/v1/payouts',
    apiKeyHeader: 'X-Payout-API-Key',
    apiKey: process.env.PAYOUT_SERVICE_API_KEY
  },
  NOTIFICATION: {
    name: 'Notification Service',
    baseUrl: process.env.NOTIFICATION_SERVICE_URL || DEFAULT_BACKEND_URL,
    prefix: '/api/v1/notifications',
    apiKeyHeader: 'X-Notification-API-Key',
    apiKey: process.env.NOTIFICATION_SERVICE_API_KEY
  },
  AI: {
    name: 'AI Cashflow Intelligence Service',
    baseUrl: process.env.AI_SERVICE_URL || DEFAULT_BACKEND_URL,
    prefix: '/api/v1/ai',
    apiKeyHeader: 'X-AI-API-Key',
    apiKey: process.env.AI_SERVICE_API_KEY
  },
  KYC: {
    name: 'Identity Verification Service',
    baseUrl: process.env.COMPLIANCE_SERVICE_URL || DEFAULT_BACKEND_URL,
    prefix: '/api/v1/kyc'
  },
  SUPPORT: {
    name: 'Support Ticket Service',
    baseUrl: process.env.COMPLIANCE_SERVICE_URL || DEFAULT_BACKEND_URL,
    prefix: '/api/v1/support'
  }
};
