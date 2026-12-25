'use client';

import { useAppAuth } from '@/lib/auth';
import type { AuthUser } from '@/lib/auth/types';
import {
  parsePersonaTier,
  tierOfPersona,
  type PersonaTier,
  type ViewPersona
} from '@/lib/view-persona';

const FALLBACK_INITIALS = 'ZX';
const FALLBACK_NAME = 'User';
const INITIALS_LENGTH = 2;

function getInitials(name?: string): string {
  if (!name) return FALLBACK_INITIALS;
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, INITIALS_LENGTH).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export interface ShellUserProps {
  persona: ViewPersona;
  initialUser?: AuthUser | null;
}

/** Signed-in user as shown by the sidebar, header and tab bar. */
export function useShellUser({ persona, initialUser }: ShellUserProps) {
  const { user: authUser, signOut } = useAppAuth();
  const user = authUser || initialUser || null;
  const tier: PersonaTier = parsePersonaTier(user?.tier) ?? tierOfPersona(persona);
  const name = user?.name || user?.email?.split('@')[0] || FALLBACK_NAME;

  return {
    user,
    tier,
    name,
    email: user?.email || '',
    initials: getInitials(name),
    onSignOut: () => signOut()
  };
}
