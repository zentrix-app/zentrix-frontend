import { TenantId } from './tenant-id';

export interface ExchangeMeta {
  id: string;
  name: string;
  chartColor: string;
  brokerUrl?: string;
  defaultCurrency: string;
}

const FALLBACK_CHART_COLOR = '#6B7280';
const FALLBACK_CURRENCY = 'USDT';

export const EXCHANGE_METADATA_MAP: ReadonlyMap<string, ExchangeMeta> = new Map<
  string,
  ExchangeMeta
>([
  [
    TenantId.ZENTRIX,
    { id: TenantId.ZENTRIX, name: 'Zentrix', chartColor: '#00FF7F', defaultCurrency: 'USDT' }
  ],
  [
    TenantId.EXNESS,
    {
      id: TenantId.EXNESS,
      name: 'Exness',
      chartColor: '#F59E0B',
      brokerUrl: 'https://www.exness.com',
      defaultCurrency: 'USD'
    }
  ],
  [
    TenantId.BINANCE,
    {
      id: TenantId.BINANCE,
      name: 'Binance',
      chartColor: '#F3BA2F',
      brokerUrl: 'https://www.binance.com',
      defaultCurrency: 'USDT'
    }
  ],
  [
    TenantId.BYBIT,
    {
      id: TenantId.BYBIT,
      name: 'Bybit',
      chartColor: '#FF9900',
      brokerUrl: 'https://www.bybit.com',
      defaultCurrency: 'USDT'
    }
  ],
  [
    TenantId.OKX,
    {
      id: TenantId.OKX,
      name: 'OKX',
      chartColor: '#3E4149',
      brokerUrl: 'https://www.okx.com',
      defaultCurrency: 'USDT'
    }
  ],
  [
    TenantId.BINGX,
    {
      id: TenantId.BINGX,
      name: 'BingX',
      chartColor: '#6366F1',
      brokerUrl: 'https://www.bingx.com',
      defaultCurrency: 'USDT'
    }
  ]
]);

export function getExchangeMeta(exchangeId: string): ExchangeMeta {
  const normalized = exchangeId.toLowerCase().trim();
  const found = EXCHANGE_METADATA_MAP.get(normalized);
  if (found) return found;

  return {
    id: normalized,
    name: normalized.charAt(0).toUpperCase() + normalized.slice(1),
    chartColor: FALLBACK_CHART_COLOR,
    defaultCurrency: FALLBACK_CURRENCY
  };
}
