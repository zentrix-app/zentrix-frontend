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
  badge?: string;
  badgeVariant?: 'vip' | 'hot' | 'default';
  items?: NavItem[];
  access?: PermissionCheck;
}

export interface NavGroup {
  label: string;
  items: NavItem[];
}

/**
 * Navigation configuration with RBAC support and Collapsible Submenu
 */
export const navGroups: NavGroup[] = [
  {
    label: 'Platform',
    items: [
      {
        title: 'Tổng Quan',
        titleKey: 'overview',
        url: '/dashboard/overview',
        icon: 'dashboard',
        isActive: false,
        items: []
      },
      {
        title: 'Quản lý Sàn',
        titleKey: 'exchangeManager',
        url: '/dashboard/exchange-manager',
        icon: 'layoutGrid',
        isActive: false,
        items: [
          {
            title: 'Danh sách',
            titleKey: 'exchangeList',
            url: '/dashboard/exchange-manager',
            icon: 'layoutGrid',
            items: []
          },
          {
            title: 'Liên kết UID',
            titleKey: 'linkUid',
            url: '/dashboard/exchange-manager/link',
            icon: 'link',
            items: []
          }
        ]
      },
      {
        title: 'Rút Tiền',
        titleKey: 'withdrawal',
        url: '/dashboard/withdrawal',
        icon: 'wallet',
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
