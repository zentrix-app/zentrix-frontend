import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { createElement } from 'react';
import { renderToString } from 'react-dom/server';
import { Theme, THEME_STORAGE_KEY, useTheme } from '@/hooks/use-theme';

type Toggle = ReturnType<typeof useTheme>['toggleTheme'];
type ToggleEvent = Parameters<Toggle>[0];

interface Env {
  attrs: Map<string, string>;
  style: { colorScheme?: string };
  metaContent: string[];
  stored: Map<string, string>;
  animations: Array<{ keyframes: unknown; options: unknown }>;
  transitions: number;
  runTransition: boolean;
  reducedMotion: boolean;
  storageThrows: boolean;
}

const g = globalThis as Record<string, unknown>;
const KEYS = ['window', 'document', 'localStorage'] as const;
const originals = new Map<string, unknown>();

function installEnv(overrides: Partial<Env> & { initialDataTheme?: string } = {}): Env {
  const env: Env = {
    attrs: new Map(),
    style: {},
    metaContent: [],
    stored: new Map(),
    animations: [],
    transitions: 0,
    runTransition: true,
    reducedMotion: false,
    storageThrows: false,
    ...overrides
  };
  if (overrides.initialDataTheme) env.attrs.set('data-theme', overrides.initialDataTheme);
  const meta = { setAttribute: (_k: string, v: string) => env.metaContent.push(v) };
  g.window = {
    innerWidth: 1000,
    innerHeight: 600,
    matchMedia: () => ({ matches: env.reducedMotion })
  };
  g.localStorage = {
    getItem: (k: string) => {
      if (env.storageThrows) throw new Error('denied');
      return env.stored.get(k) ?? null;
    },
    setItem: (k: string, v: string) => {
      if (env.storageThrows) throw new Error('denied');
      env.stored.set(k, v);
    }
  };
  const documentElement = {
    getAttribute: (k: string) => env.attrs.get(k) ?? null,
    setAttribute: (k: string, v: string) => env.attrs.set(k, v),
    style: env.style,
    animate: (keyframes: unknown, options: unknown) => env.animations.push({ keyframes, options })
  };
  const doc: Record<string, unknown> = {
    documentElement,
    querySelector: () => meta
  };
  if (env.runTransition) {
    doc.startViewTransition = (cb: () => void) => {
      env.transitions += 1;
      cb();
      return { ready: Promise.resolve() };
    };
  }
  g.document = doc;
  return env;
}

function renderHook(): ReturnType<typeof useTheme> {
  let result: ReturnType<typeof useTheme> | undefined;
  const Probe = () => {
    result = useTheme();
    return null;
  };
  renderToString(createElement(Probe));
  if (!result) throw new Error('hook not rendered');
  return result;
}

beforeEach(() => {
  for (const k of KEYS) originals.set(k, g[k]);
});
afterEach(() => {
  for (const k of KEYS) {
    if (originals.get(k) === undefined) delete g[k];
    else g[k] = originals.get(k);
  }
});

const flush = () => new Promise((r) => setTimeout(r, 0));
const clickAt = (x: number, y: number): ToggleEvent =>
  ({ clientX: x, clientY: y }) as unknown as ToggleEvent;

describe('useTheme initial theme', () => {
  it('defaults to dark when window is unavailable', () => {
    delete g.window;
    expect(renderHook().theme).toBe(Theme.Dark);
  });

  it('prefers stored value, then data-theme attribute, else dark', () => {
    installEnv({ stored: new Map([[THEME_STORAGE_KEY, 'light']]), initialDataTheme: 'dark' });
    expect(renderHook()).toMatchObject({ theme: Theme.Light, isDark: false });
    installEnv({ stored: new Map([[THEME_STORAGE_KEY, 'junk']]), initialDataTheme: 'light' });
    expect(renderHook().theme).toBe(Theme.Light);
    installEnv({ stored: new Map([[THEME_STORAGE_KEY, 'junk']]) });
    expect(renderHook()).toMatchObject({ theme: Theme.Dark, isDark: true });
  });

  it('falls back to dark when storage throws', () => {
    installEnv({ storageThrows: true, initialDataTheme: 'light' });
    expect(renderHook().theme).toBe(Theme.Dark);
  });
});

describe('useTheme toggleTheme', () => {
  it('switches instantly with reduced motion', () => {
    const env = installEnv({ reducedMotion: true });
    renderHook().toggleTheme(clickAt(10, 10));
    expect(env.transitions).toBe(0);
    expect(env.attrs.get('data-theme')).toBe('light');
    expect(env.style.colorScheme).toBe('light');
    expect(env.metaContent).toEqual(['#f8fafc']);
    expect(env.stored.get(THEME_STORAGE_KEY)).toBe('light');
  });

  it('switches instantly without View Transition support, ignoring storage errors', () => {
    const env = installEnv({ runTransition: false, storageThrows: true });
    expect(() => renderHook().toggleTheme()).not.toThrow();
    expect(env.attrs.get('data-theme')).toBe('light');
  });

  it('toggles from light to dark', () => {
    const env = installEnv({ reducedMotion: true, initialDataTheme: 'light' });
    renderHook().toggleTheme();
    expect(env.attrs.get('data-theme')).toBe('dark');
    expect(env.metaContent).toEqual(['#0a1117']);
  });

  it('runs a circular ripple from the pointer position', async () => {
    const env = installEnv();
    renderHook().toggleTheme(clickAt(100, 50));
    await flush();
    expect(env.transitions).toBe(1);
    expect(env.stored.get(THEME_STORAGE_KEY)).toBe('light');
    const radius = Math.hypot(900, 550);
    expect(env.animations).toEqual([
      {
        keyframes: {
          clipPath: ['circle(0px at 100px 50px)', `circle(${radius}px at 100px 50px)`]
        },
        options: {
          duration: 450,
          easing: 'cubic-bezier(0.4, 0, 0.2, 1)',
          pseudoElement: '::view-transition-new(root)'
        }
      }
    ]);
  });

  it('centers the ripple on the target for keyboard (0,0) events', async () => {
    const env = installEnv();
    const event = {
      clientX: 0,
      clientY: 0,
      currentTarget: { getBoundingClientRect: () => ({ left: 10, top: 20, width: 40, height: 60 }) }
    } as unknown as ToggleEvent;
    renderHook().toggleTheme(event);
    await flush();
    const keyframes = env.animations[0]?.keyframes as { clipPath: string[] };
    expect(keyframes.clipPath[0]).toBe('circle(0px at 30px 50px)');
  });

  it('keeps (0,0) when currentTarget has no rect, and centers on window without event', async () => {
    const env = installEnv();
    renderHook().toggleTheme({
      clientX: 0,
      clientY: 0,
      currentTarget: {}
    } as unknown as ToggleEvent);
    renderHook().toggleTheme();
    await flush();
    const clips = env.animations.map((a) => (a.keyframes as { clipPath: string[] }).clipPath[0]);
    expect(clips).toEqual(['circle(0px at 0px 0px)', 'circle(0px at 500px 300px)']);
  });
});
