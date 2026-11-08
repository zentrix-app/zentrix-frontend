import { Icons } from '@/components/icons';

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
        url: '/dashboard/overview',
        icon: 'dashboard',
        isActive: false,
        items: []
      },
      {
        title: 'Quản lí Sàn',
        titleKey: 'exchangeManager',
        url: '/dashboard/exchange-manager',
        icon: 'layoutGrid',
        isActive: false,
        items: []
      },
      {
        title: 'Cài đặt',
        titleKey: 'setting',
        url: '/dashboard/setting',
        icon: 'settings',
        isActive: false,
        items: []
      }
    ]
  }
];
