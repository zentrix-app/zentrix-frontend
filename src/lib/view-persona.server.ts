import { cookies } from 'next/headers';
import { parseViewPersona, VIEW_PERSONA_COOKIE, type ViewPersona } from './view-persona';

export async function getViewPersona(): Promise<ViewPersona> {
  const store = await cookies();
  return parseViewPersona(store.get(VIEW_PERSONA_COOKIE)?.value);
}
