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
    AI_CASHFLOW: '/dashboard/ai-cashflow',
    SETTING: '/dashboard/setting',
    NETWORK: '/dashboard/network',
    TRADES: '/dashboard/trades',
    WALLET: '/dashboard/wallet',
    NOTIFICATIONS: '/dashboard/notifications'
  }
} as const;

/** Tickets are free text from the broker, so they must be encoded in links. */
export const tradeDetailHref = (ticket: string | number): string =>
  `${ROUTES.DASHBOARD.TRADES}/${encodeURIComponent(ticket)}`;

export const DEFAULT_AUTH_REDIRECT = ROUTES.DASHBOARD.TRADES;
export const DEFAULT_UNAUTH_REDIRECT = ROUTES.AUTH.SIGN_IN;

const DEFAULT_ROUTE_BY_TIER: Record<PersonaTierEnum, string> = {
  [PersonaTierEnum.F0]: ROUTES.DASHBOARD.TRADES,
  [PersonaTierEnum.F1]: ROUTES.DASHBOARD.TRADES,
  [PersonaTierEnum.F2]: ROUTES.DASHBOARD.TRADES
};

/** Resolves the role-appropriate landing page after authentication. */
export function getDefaultDashboardRoute(tier?: string | null): string {
  if (tier && tier in DEFAULT_ROUTE_BY_TIER) {
    return DEFAULT_ROUTE_BY_TIER[tier as PersonaTierEnum];
  }
  return DEFAULT_AUTH_REDIRECT;
}
