import { ROUTES } from '@/config/routes';
import type { ViewPersona } from '@/lib/view-persona';
import type { Notification } from '../utils/store';

// Fixed "now" for mock data so server and client render the same relative times
export const MOCK_NOW = Date.parse('2026-11-08T10:15:00+07:00');

function ago(minutes: number): string {
  return new Date(MOCK_NOW - minutes * 60_000).toISOString();
}

const TRADE = `${ROUTES.DASHBOARD.TRADES}/88812345`;
const HOUR = 60;
const DAY = 24 * HOUR;

export const PERSONA_NOTIFICATIONS: Record<ViewPersona, Notification[]> = {
  f0: [
    {
      id: 'f0-1',
      kind: 'commission',
      title: 'Hoa hồng +30.00 USD',
      body: 'Lệnh #88812401 · Lê Văn Hùng',
      status: 'unread',
      createdAt: ago(3),
      href: ROUTES.DASHBOARD.TRADES
    },
    {
      id: 'f0-2',
      kind: 'network',
      title: 'Trader mới liên kết',
      body: 'Phan Thị Mỹ Duyên vào nhánh Trần Thị Lan',
      status: 'unread',
      createdAt: ago(28),
      href: ROUTES.DASHBOARD.NETWORK
    },
    {
      id: 'f0-3',
      kind: 'clawback',
      title: 'Sàn thu hồi −60.00 USD',
      body: 'Lệnh #88812345 · scalping',
      status: 'unread',
      createdAt: ago(8 * HOUR),
      href: TRADE
    },
    {
      id: 'f0-4',
      kind: 'withdrawal',
      title: 'Rút 2,000.00 USDT thành công',
      body: 'WD-0006 · đủ 15 block xác nhận',
      status: 'read',
      createdAt: ago(2 * DAY + 20 * HOUR),
      href: ROUTES.DASHBOARD.WALLET
    },
    {
      id: 'f0-5',
      kind: 'network',
      title: 'Đã lưu giao kèo R1',
      body: 'Lê Quốc Bảo · 72.5% từ 04/11 15:00',
      status: 'read',
      createdAt: ago(3 * DAY + 19 * HOUR),
      href: ROUTES.DASHBOARD.NETWORK
    },
    {
      id: 'f0-6',
      kind: 'system',
      title: 'Bảo trì cổng rút tiền',
      body: 'Tạm dừng rút 02:00 – 02:30 ngày 03/11',
      status: 'read',
      createdAt: ago(5 * DAY + 2 * HOUR),
      href: ROUTES.DASHBOARD.WALLET
    }
  ],
  f1: [
    {
      id: 'f1-1',
      kind: 'commission',
      title: 'Hoa hồng +42.00 USD',
      body: 'Lệnh #88812401 · Lê Văn Hùng',
      status: 'unread',
      createdAt: ago(3),
      href: ROUTES.DASHBOARD.TRADES
    },
    {
      id: 'f1-2',
      kind: 'network',
      title: 'Trader mới liên kết',
      body: 'Phan Thị Mỹ Duyên vào nhánh của bạn',
      status: 'unread',
      createdAt: ago(28),
      href: ROUTES.DASHBOARD.NETWORK
    },
    {
      id: 'f1-3',
      kind: 'clawback',
      title: 'Sàn thu hồi −84.00 USD',
      body: 'Lệnh #88812345 · scalping',
      status: 'unread',
      createdAt: ago(8 * HOUR),
      href: TRADE
    },
    {
      id: 'f1-4',
      kind: 'withdrawal',
      title: 'Rút 1,500.00 USDT thành công',
      body: 'Đủ 15 block xác nhận',
      status: 'read',
      createdAt: ago(3 * DAY + 4 * HOUR),
      href: ROUTES.DASHBOARD.WALLET
    },
    {
      id: 'f1-5',
      kind: 'system',
      title: 'Bảo trì cổng rút tiền',
      body: 'Tạm dừng rút 02:00 – 02:30 ngày 03/11',
      status: 'read',
      createdAt: ago(5 * DAY + 2 * HOUR),
      href: ROUTES.DASHBOARD.WALLET
    }
  ],
  f2: [
    {
      id: 'f2-1',
      kind: 'commission',
      title: 'Hoàn phí +28.00 USD',
      body: 'Lệnh #88812401 · XAUUSD 12.50 lot',
      status: 'unread',
      createdAt: ago(33),
      href: ROUTES.DASHBOARD.TRADES
    },
    {
      id: 'f2-2',
      kind: 'clawback',
      title: 'Sàn thu hồi −56.00 USD',
      body: 'Lệnh #88812345 · số dư còn −6.00 USD, chưa rút được',
      status: 'unread',
      createdAt: ago(8 * HOUR + 10),
      href: TRADE
    },
    {
      id: 'f2-3',
      kind: 'withdrawal',
      title: 'Rút 500.00 USDT thành công',
      body: 'Đủ 15 block xác nhận',
      status: 'read',
      createdAt: ago(6 * DAY),
      href: ROUTES.DASHBOARD.WALLET
    },
    {
      id: 'f2-4',
      kind: 'network',
      title: 'Đã liên kết đại lý',
      body: 'Mã LAN2025 · hoàn phí tính cho lệnh đóng từ 05/10/2026',
      status: 'read',
      createdAt: ago(34 * DAY),
      href: ROUTES.DASHBOARD.OVERVIEW
    }
  ],
  'f2-unlinked': [
    {
      id: 'f2u-1',
      kind: 'system',
      title: 'Chưa liên kết đại lý',
      body: 'Nhập mã đại lý F1 để bắt đầu nhận hoàn phí',
      status: 'unread',
      createdAt: ago(2 * HOUR),
      href: `${ROUTES.DASHBOARD.OVERVIEW}#link-agent`
    },
    {
      id: 'f2u-2',
      kind: 'system',
      title: 'Chào mừng đến Zentrix',
      body: 'Tài khoản Exness của bạn đã được nhận diện',
      status: 'read',
      createdAt: ago(2 * DAY),
      href: ROUTES.DASHBOARD.OVERVIEW
    }
  ]
};
