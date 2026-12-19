import { redirect } from 'next/navigation';
import { DEFAULT_AUTH_REDIRECT } from '@/config/routes';

export default function SettingsPage() {
  redirect(DEFAULT_AUTH_REDIRECT);
}
