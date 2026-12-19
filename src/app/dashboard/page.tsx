import { redirect } from 'next/navigation';
import { getDefaultDashboardRoute } from '@/config/routes';
import { tierOfPersona } from '@/lib/view-persona';
import { getViewPersona } from '@/lib/view-persona.server';

export default async function Dashboard() {
  const persona = await getViewPersona();
  redirect(getDefaultDashboardRoute(tierOfPersona(persona)));
}
