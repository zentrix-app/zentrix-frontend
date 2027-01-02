/**
 * Shared Domain Constants & Global Enums for Zentrix
 * Conforms to AGENTS.md Rules 10 (Constant Extraction) & 15 (Enum Priority)
 */

export enum Currency {
  USD = 'USD',
  USDT = 'USDT'
}

export enum CryptoAsset {
  USDT = 'USDT',
  TRX = 'TRX',
  ETH = 'ETH',
  BTC = 'BTC',
  BNB = 'BNB'
}

export enum BlockchainNetwork {
  TRC20 = 'TRC20',
  ERC20 = 'ERC20',
  BSC = 'BSC',
  POLYGON = 'POLYGON',
  ARBITRUM = 'ARBITRUM'
}

export const BLOCKCHAIN_EXPLORERS = {
  // Payouts run on BSC testnet; change this together with the backend's CHAIN_ID
  BSC: (hash: string) => `https://testnet.bscscan.com/tx/${hash}`,
  ETHEREUM: (hash: string) => `https://etherscan.io/tx/${hash}`,
  ARBITRUM: (hash: string) => `https://arbiscan.io/tx/${hash}`,
  POLYGON: (hash: string) => `https://polygonscan.com/tx/${hash}`
} as const;

export const DEFAULT_PORTS = {
  BACKEND: 8080,
  FRONTEND: 3000
} as const;

export const DEFAULT_SERVICE_URLS = {
  BACKEND: `http://localhost:${DEFAULT_PORTS.BACKEND}`,
  FRONTEND: `http://localhost:${DEFAULT_PORTS.FRONTEND}`
} as const;

export const STORAGE_KEYS = {
  NOTIFICATIONS: 'zentrix_notifications_v1',
  AUTH_TOKEN: 'zentrix_auth_token',
  VIEW_PERSONA: 'zentrix_view_persona'
} as const;

export const PAGINATION_DEFAULTS = {
  PAGE_INDEX: 1,
  PAGE_SIZE: 10,
  PAGE_SIZE_OPTIONS: [10, 20, 50, 100]
} as const;

export const QUERY_STALE_TIME_MS = {
  DEFAULT: 60_000,
  REALTIME: 10_000
} as const;

export enum ClawbackReason {
  SCALPING = 'scalping',
  FRAUD = 'fraud',
  CHARGEBACK = 'chargeback',
  OTHER = 'other'
}

export const MAIN_CONTENT_ID = 'main-content';
