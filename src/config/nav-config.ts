import { Icons } from '@/components/icons';
import { ROUTES } from './routes';

export interface PermissionCheck {
  permission?: string;
  plan?: string;
  feature?: string;
  role?: string;
}

export interface NavItem {
  title: string;
  titleKey?: string;
  url: string;
  disabled?: boolean;
  external?: boolean;
  shortcut?: [string, string];
  icon?: keyof typeof Icons;
  label?: string;
  description?: string;
  isActive?: boolean;
  items?: NavItem[];
  access?: PermissionCheck;
}

export interface NavGroup {
  label: string;
  items: NavItem[];
}

export const navGroups: NavGroup[] = [
  {
    label: 'Overview',
    items: [
      {
        title: 'Dashboard',
        titleKey: 'dashboard',
        url: ROUTES.DASHBOARD.OVERVIEW,
        icon: 'dashboard',
        isActive: false,
        items: []
      },
      {
        title: 'Exchange Manager',
        titleKey: 'exchangeManager',
        url: ROUTES.DASHBOARD.EXCHANGE_MANAGER,
        icon: 'layoutGrid',
        isActive: false,
        items: []
      },
      {
        title: 'Settings',
        titleKey: 'setting',
        url: ROUTES.DASHBOARD.SETTING,
        icon: 'settings',
        isActive: false,
        items: []
      }
    ]
  }
];
