// Which role the portal UI renders as; UI-only until views are wired to the real tier
export enum ViewPersona {
  F0 = 'f0',
  F1 = 'f1',
  F2 = 'f2',
  F2_UNLINKED = 'f2-unlinked'
}

export enum PersonaTier {
  F0 = 'F0',
  F1 = 'F1',
  F2 = 'F2'
}

export const VIEW_PERSONA_COOKIE = 'zentrix_view_persona';
export const VIEW_PERSONAS: ViewPersona[] = [
  ViewPersona.F0,
  ViewPersona.F1,
  ViewPersona.F2,
  ViewPersona.F2_UNLINKED
];
export const DEFAULT_VIEW_PERSONA: ViewPersona = ViewPersona.F0;

// Role preview switcher is hidden in production builds unless explicitly enabled
export const ROLE_PREVIEW_ENABLED =
  process.env.NODE_ENV !== 'production' || process.env.NEXT_PUBLIC_ROLE_PREVIEW === 'true';

export function parseViewPersona(value?: string | null): ViewPersona {
  return VIEW_PERSONAS.find((persona) => persona === value) ?? DEFAULT_VIEW_PERSONA;
}

const PERSONA_TIERS: readonly PersonaTier[] = [PersonaTier.F0, PersonaTier.F1, PersonaTier.F2];

export function parsePersonaTier(value?: string | null): PersonaTier | undefined {
  return PERSONA_TIERS.find((tier) => tier === value);
}

const PERSONA_TIER_MAP: Record<ViewPersona, PersonaTier> = {
  [ViewPersona.F0]: PersonaTier.F0,
  [ViewPersona.F1]: PersonaTier.F1,
  [ViewPersona.F2]: PersonaTier.F2,
  [ViewPersona.F2_UNLINKED]: PersonaTier.F2
};

export function tierOfPersona(persona: ViewPersona): PersonaTier {
  return PERSONA_TIER_MAP[persona] ?? PersonaTier.F2;
}
