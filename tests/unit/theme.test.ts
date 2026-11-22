import { describe, expect, it } from 'bun:test';
import { Theme, THEME_STORAGE_KEY } from '@/hooks/use-theme';

describe('Theme Constants & Enums', () => {
  it('exposes correct Theme enum values', () => {
    expect(Theme.Light).toBe(Theme.Light);
    expect(Theme.Dark).toBe(Theme.Dark);
    expect(String(Theme.Light)).toBe('light');
    expect(String(Theme.Dark)).toBe('dark');
  });

  it('uses standard storage key', () => {
    expect(THEME_STORAGE_KEY).toBe('zentrix-theme');
  });
});
