import type { TenantConfig } from '@/types/tenant';
import {
  BINANCE_TENANT_CONFIG,
  BINGX_TENANT_CONFIG,
  BYBIT_TENANT_CONFIG,
  DEFAULT_TENANT_CONFIG,
  EXNESS_TENANT_CONFIG,
  OKX_TENANT_CONFIG
} from './tenants/tenant-configs';
import { TenantId } from './tenants/tenant-id';

export { TenantId } from './tenants/tenant-id';
export { EXCHANGE_METADATA_MAP, getExchangeMeta } from './tenants/exchange-meta';
export type { ExchangeMeta } from './tenants/exchange-meta';
export { DEFAULT_TENANT_CONFIG } from './tenants/tenant-configs';

export const TENANT_REGISTRY: ReadonlyMap<string, TenantConfig> = new Map<string, TenantConfig>([
  [TenantId.DEFAULT, DEFAULT_TENANT_CONFIG],
  [TenantId.ZENTRIX, DEFAULT_TENANT_CONFIG],
  [TenantId.EXNESS, EXNESS_TENANT_CONFIG],
  [TenantId.BINANCE, BINANCE_TENANT_CONFIG],
  [TenantId.BYBIT, BYBIT_TENANT_CONFIG],
  [TenantId.OKX, OKX_TENANT_CONFIG],
  [TenantId.BINGX, BINGX_TENANT_CONFIG]
]);
