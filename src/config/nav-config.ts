import { Icons } from '@/components/icons';
import { PersonaTier } from '@/lib/view-persona';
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
  // Shows the unread notification badge
  kind?: 'link' | 'notifications';
  // Roles that see this item; all when omitted
  tiers?: PersonaTier[];
  // Hidden while no identity check is required and none was sent
  kycOnly?: boolean;
  // Compact label for the mobile tab bar
  shortTitleKey?: string;
  // Role-specific label keys
  titleKeyByTier?: Partial<Record<PersonaTier, string>>;
}

export interface NavGroup {
  label: string;
  labelKey?: string;
  // Excluded from the mobile tab bar
  hideOnMobile?: boolean;
  items: NavItem[];
}

// titleKey/labelKey resolve in the `portal` namespace
export const navGroups: NavGroup[] = [
  {
    label: 'Main',
    labelKey: 'navMain',
    items: [
      {
        title: 'Agent network',
        titleKey: 'nav.network',
        titleKeyByTier: { [PersonaTier.F1]: 'nav.branch' },
        shortTitleKey: 'tab.network',
        url: ROUTES.DASHBOARD.NETWORK,
        icon: 'zNetwork',
        tiers: [PersonaTier.F0, PersonaTier.F1]
      },
      {
        title: 'Trades',
        titleKey: 'nav.trades',
        titleKeyByTier: { [PersonaTier.F2]: 'nav.myTrades' },
        shortTitleKey: 'tab.trades',
        url: ROUTES.DASHBOARD.TRADES,
        icon: 'zTrades'
      },
      {
        title: 'Wallet',
        titleKey: 'nav.wallet',
        shortTitleKey: 'tab.wallet',
        url: ROUTES.DASHBOARD.WALLET,
        icon: 'zWallet'
      },
      {
        title: 'AI Cashflow',
        titleKey: 'nav.aiCashflow',
        shortTitleKey: 'tab.aiCashflow',
        url: ROUTES.DASHBOARD.AI_CASHFLOW,
        icon: 'zAiAgent'
      }
    ]
  },
  {
    label: 'Other',
    labelKey: 'navOther',
    hideOnMobile: true,
    items: [
      {
        title: 'Notifications',
        titleKey: 'nav.notifications',
        url: ROUTES.DASHBOARD.NOTIFICATIONS,
        icon: 'zBell',
        kind: 'notifications'
      },
      {
        title: 'Identity check',
        titleKey: 'nav.kyc',
        url: ROUTES.DASHBOARD.KYC,
        icon: 'userCheck',
        kycOnly: true
      },
      { title: 'Support', titleKey: 'nav.support', url: ROUTES.DASHBOARD.SUPPORT, icon: 'help' }
    ]
  }
];
