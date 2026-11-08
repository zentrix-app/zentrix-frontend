import { ExchangeClient } from './exchange-client';
import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Quản Lý Sàn',
  description: 'Quản lý đại lý, cây thành viên và hoa hồng'
};

export default function ExchangeManagerPage() {
  return <ExchangeClient />;
}
