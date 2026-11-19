// Which role the portal UI renders as; UI-only until views are wired to the real tier
export type ViewPersona = 'f0' | 'f1' | 'f2' | 'f2-unlinked';
export type PersonaTier = 'F0' | 'F1' | 'F2';

export const VIEW_PERSONA_COOKIE = 'zentrix_view_persona';
export const VIEW_PERSONAS: ViewPersona[] = ['f0', 'f1', 'f2', 'f2-unlinked'];
export const DEFAULT_VIEW_PERSONA: ViewPersona = 'f0';

// Role preview switcher is hidden in production builds unless explicitly enabled
export const ROLE_PREVIEW_ENABLED =
  process.env.NODE_ENV !== 'production' || process.env.NEXT_PUBLIC_ROLE_PREVIEW === 'true';

export function parseViewPersona(value?: string | null): ViewPersona {
  return VIEW_PERSONAS.includes(value as ViewPersona)
    ? (value as ViewPersona)
    : DEFAULT_VIEW_PERSONA;
}

export function tierOfPersona(persona: ViewPersona): PersonaTier {
  if (persona === 'f0') return 'F0';
  if (persona === 'f1') return 'F1';
  return 'F2';
}
