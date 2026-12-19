import { describe, expect, it } from 'bun:test';
import { defaultLocale, isLocale, resolveLocale } from '@/i18n/config';
import {
  DEFAULT_VIEW_PERSONA,
  parsePersonaTier,
  parseViewPersona,
  PersonaTierEnum,
  ViewPersonaEnum
} from '@/lib/view-persona';

describe('locale guards', () => {
  it('accepts supported locales', () => {
    expect(isLocale('vi')).toBe(true);
    expect(isLocale('en')).toBe(true);
  });

  it('rejects unsupported or non-string values', () => {
    expect(isLocale('fr')).toBe(false);
    expect(isLocale(undefined)).toBe(false);
    expect(isLocale(null)).toBe(false);
    expect(isLocale(42)).toBe(false);
  });

  it('resolveLocale returns the value when supported', () => {
    expect(resolveLocale('en')).toBe('en');
  });

  it('resolveLocale falls back to the default for tampered cookies', () => {
    expect(resolveLocale('../../etc/passwd')).toBe(defaultLocale);
    expect(resolveLocale('')).toBe(defaultLocale);
    expect(resolveLocale(undefined)).toBe(defaultLocale);
  });
});

describe('persona guards', () => {
  it('parsePersonaTier returns known tiers only', () => {
    expect(parsePersonaTier('F1')).toBe(PersonaTierEnum.F1);
    expect(parsePersonaTier('F9')).toBeUndefined();
    expect(parsePersonaTier('f1')).toBeUndefined();
    expect(parsePersonaTier(null)).toBeUndefined();
    expect(parsePersonaTier(undefined)).toBeUndefined();
  });

  it('parseViewPersona returns known personas and defaults otherwise', () => {
    expect(parseViewPersona('f2-unlinked')).toBe(ViewPersonaEnum.F2_UNLINKED);
    expect(parseViewPersona('admin')).toBe(DEFAULT_VIEW_PERSONA);
    expect(parseViewPersona(undefined)).toBe(DEFAULT_VIEW_PERSONA);
  });
});
