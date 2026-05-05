export const ROUTES = {
  HOME: '/',
  SIGN_IN: '/sign-in',
  SIGN_UP: '/sign-up',
  DASHBOARD: '/dashboard',
  CONTACTS: '/dashboard/contacts',
  COMPANIES: '/dashboard/companies',
  DEALS: '/dashboard/deals',
  ANALYTICS: '/dashboard/analytics',
  SETTINGS: '/dashboard/settings',
} as const;

export const NAV_ITEMS = [
  { label: 'Dashboard', href: ROUTES.DASHBOARD, icon: 'LayoutDashboard' },
  { label: 'Contacts', href: ROUTES.CONTACTS, icon: 'Users' },
  { label: 'Companies', href: ROUTES.COMPANIES, icon: 'Building2' },
  { label: 'Deals', href: ROUTES.DEALS, icon: 'FileText' },
  { label: 'Analytics', href: ROUTES.ANALYTICS, icon: 'BarChart3' },
] as const;

export const BOTTOM_NAV_ITEMS = [
  { label: 'Settings', href: ROUTES.SETTINGS, icon: 'Settings' },
] as const;
