import { NavGroup } from '@/types';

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
        url: '/dashboard/overview',
        icon: 'dashboard',
        isActive: false,
        shortcut: ['d', 'd'],
        items: []
      },
      {
        title: 'Hoàn Phí',
        url: '#',
        icon: 'refresh',
        isActive: true,
        items: [
          {
            title: 'Sàn Manager',
            url: '/dashboard/rebate/list',
            icon: 'layoutGrid'
          },
          {
            title: 'Rút Tiền',
            url: '/dashboard/rebate/withdraw',
            icon: 'download'
          }
        ]
      }
    ]
  }
];
