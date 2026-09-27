import { SettingClient } from './setting-client';
import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Cài Đặt',
  description: 'Thiết lập tài khoản và tài chính'
};

export default function SettingsPage() {
  return <SettingClient />;
}
