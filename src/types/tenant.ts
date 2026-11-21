export enum AuthRequirement {
  UID_ONLY = 'uid_only',
  API_KEY = 'api_key',
  OAUTH = 'oauth'
}

export enum AuthProvider {
  NATIVE = 'native',
  KEYCLOAK = 'keycloak'
}

export interface TenantBrandConfig {
  name: string;
  tagline?: string;
  logo: {
    light: string;
    dark: string;
    alt: string;
    width?: number;
    height?: number;
  };
  favicon: string;
  meta: {
    title: string;
    description: string;
    keywords?: string[];
  };
}

export interface TenantExchangeConfig {
  id: string;
  name: string;
  defaultCurrency: string;
  authRequirement: AuthRequirement | 'uid_only' | 'api_key' | 'oauth';
  supportUrl?: string;
  brokerUrl?: string;
  chartColor?: string;
}

export interface TenantAuthConfig {
  provider: AuthProvider | 'native' | 'keycloak';
  keycloak?: {
    realm: string;
    clientId: string;
    url: string;
  };
}

export interface TenantThemeConfig {
  themeName?: string;
  primaryColor?: string;
  primaryForeground?: string;
}

export interface TenantConfig {
  id: string;
  brand: TenantBrandConfig;
  exchange: TenantExchangeConfig;
  auth: TenantAuthConfig;
  theme?: TenantThemeConfig;
  customNavigation?: Array<{
    title: string;
    url: string;
    icon?: string;
  }>;
}

export function isTenantConfig(obj: unknown): obj is TenantConfig {
  if (!obj || typeof obj !== 'object') return false;
  const candidate = obj as Record<string, unknown>;
  return (
    typeof candidate.id === 'string' &&
    typeof candidate.brand === 'object' &&
    candidate.brand !== null &&
    typeof (candidate.brand as Record<string, unknown>).name === 'string' &&
    typeof candidate.exchange === 'object' &&
    candidate.exchange !== null &&
    typeof (candidate.exchange as Record<string, unknown>).id === 'string' &&
    typeof candidate.auth === 'object' &&
    candidate.auth !== null
  );
}
