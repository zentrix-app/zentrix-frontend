import { Icons } from '@/components/icons';

export interface AdminNavItem {
  title: string;
  url: string;
  icon: keyof typeof Icons;
  description?: string;
  badge?: string;
}

export const ADMIN_NAV_ITEMS: AdminNavItem[] = [
  {
    title: 'Tổng Quan Hệ Thống',
    url: '/admin',
    icon: 'dashboard',
    description: 'Báo cáo số dư ví nóng, tải hệ thống và tình trạng backend'
  },
  {
    title: 'Quản Lý Payout & Ví Nóng',
    url: '/admin/payouts',
    icon: 'coin',
    description: 'Duyệt lệnh rút tiền, giám sát quỹ EVM và phát sóng lại lệnh lỗi'
  },
  {
    title: 'Quản Trị Tenant & Sàn',
    url: '/admin/tenants',
    icon: 'layoutGrid',
    description: 'Thiết lập Master IB F0, quản trị mã sàn và kết nối API'
  },
  {
    title: 'Thanh Tra Cây Affiliate',
    url: '/admin/tree',
    icon: 'history',
    description: 'Tra cứu cấu trúc cây đại lý bất kỳ trong hệ thống'
  }
];
