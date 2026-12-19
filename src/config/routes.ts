import { PersonaTierEnum } from '@/lib/view-persona';

export const ROUTES = {
  HOME: '/',
  AUTH: {
    ROOT: '/auth',
    SIGN_IN: '/auth/sign-in',
    SIGN_UP: '/auth/sign-up'
  },
  DASHBOARD: {
    ROOT: '/dashboard',
    OVERVIEW: '/dashboard/overview',
    EXCHANGE_MANAGER: '/dashboard/exchange-manager',
    SETTING: '/dashboard/setting',
    NETWORK: '/dashboard/network',
    TRADES: '/dashboard/trades',
    WALLET: '/dashboard/wallet',
    NOTIFICATIONS: '/dashboard/notifications'
  }
} as const;

export const DEFAULT_AUTH_REDIRECT = ROUTES.DASHBOARD.NETWORK;
export const DEFAULT_UNAUTH_REDIRECT = ROUTES.AUTH.SIGN_IN;

const DEFAULT_ROUTE_BY_TIER: Record<PersonaTierEnum, string> = {
  [PersonaTierEnum.F0]: ROUTES.DASHBOARD.NETWORK,
  [PersonaTierEnum.F1]: ROUTES.DASHBOARD.NETWORK,
  [PersonaTierEnum.F2]: ROUTES.DASHBOARD.TRADES
};

/** Resolves the role-appropriate landing page after authentication. */
export function getDefaultDashboardRoute(tier?: string | null): string {
  if (tier && tier in DEFAULT_ROUTE_BY_TIER) {
    return DEFAULT_ROUTE_BY_TIER[tier as PersonaTierEnum];
  }
  return DEFAULT_AUTH_REDIRECT;
}
