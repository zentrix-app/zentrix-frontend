// Which role the portal UI renders as; UI-only until views are wired to the real tier
export enum ViewPersonaEnum {
  F0 = 'f0',
  F1 = 'f1',
  F2 = 'f2',
  F2_UNLINKED = 'f2-unlinked'
}
export type ViewPersona = ViewPersonaEnum | 'f0' | 'f1' | 'f2' | 'f2-unlinked';
export const ViewPersona = ViewPersonaEnum;

export enum PersonaTierEnum {
  F0 = 'F0',
  F1 = 'F1',
  F2 = 'F2'
}
export type PersonaTier = PersonaTierEnum | 'F0' | 'F1' | 'F2';
export const PersonaTier = PersonaTierEnum;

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

const PERSONA_TIERS: readonly PersonaTier[] = [
  PersonaTierEnum.F0,
  PersonaTierEnum.F1,
  PersonaTierEnum.F2
];

export function parsePersonaTier(value?: string | null): PersonaTier | undefined {
  return PERSONA_TIERS.find((tier) => tier === value);
}

const PERSONA_TIER_MAP: Record<ViewPersona, PersonaTier> = {
  [ViewPersonaEnum.F0]: PersonaTierEnum.F0,
  [ViewPersonaEnum.F1]: PersonaTierEnum.F1,
  [ViewPersonaEnum.F2]: PersonaTierEnum.F2,
  [ViewPersonaEnum.F2_UNLINKED]: PersonaTierEnum.F2
};

export function tierOfPersona(persona: ViewPersona): PersonaTier {
  return PERSONA_TIER_MAP[persona] ?? PersonaTierEnum.F2;
}
