import { redirect } from 'next/navigation';
import { ROUTES } from '@/config/routes';

export default function LegacyOverviewRedirect() {
  redirect(ROUTES.DASHBOARD.AI_CASHFLOW);
}
