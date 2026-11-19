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

export const DEFAULT_AUTH_REDIRECT = ROUTES.DASHBOARD.OVERVIEW;
export const DEFAULT_UNAUTH_REDIRECT = ROUTES.AUTH.SIGN_IN;
