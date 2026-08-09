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

/**
 * Navigation configuration with RBAC support
 *
 * This configuration is used for both the sidebar navigation and Cmd+K bar.
 * Items are organized into groups, each rendered with a SidebarGroupLabel.
 *
 * RBAC Access Control:
 * Each navigation item can have an `access` property that controls visibility
 * based on permissions, roles, and user tier.
 *
 * Examples:
 *
 * 1. Require specific permission:
 *    access: { permission: 'f1:set_rate_f2' }
 *
 * 2. Require specific role (tier):
 *    access: { role: 'F0' }
 *
 * Note: The `visible` function is deprecated but still supported for backward compatibility.
 * Use the `access` property for new items.
 */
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
