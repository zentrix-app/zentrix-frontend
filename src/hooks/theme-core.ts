export enum Theme {
  Light = 'light',
  Dark = 'dark'
}

export const THEME_STORAGE_KEY = 'zentrix-theme' as const;

export const DEFAULT_THEME = Theme.Light;

export const THEME_COLORS: Record<Theme, string> = {
  [Theme.Light]: '#f8fafc',
  [Theme.Dark]: '#0a1117'
};

const REDUCED_MOTION_QUERY = '(prefers-reduced-motion: reduce)';
const RIPPLE_DURATION_MS = 450;
const RIPPLE_EASING = 'cubic-bezier(0.4, 0, 0.2, 1)';
const RIPPLE_PSEUDO_ELEMENT = '::view-transition-new(root)';

interface PointerLike {
  clientX?: number;
  clientY?: number;
  currentTarget?: unknown;
}

const isTheme = (value: string | null): value is Theme =>
  value === Theme.Light || value === Theme.Dark;

export const parseTheme = (value: string | null): Theme => (isTheme(value) ? value : DEFAULT_THEME);

export const resolveInitialTheme = (): Theme => {
  if (typeof window === 'undefined') return DEFAULT_THEME;
  try {
    const stored = localStorage.getItem(THEME_STORAGE_KEY);
    return isTheme(stored)
      ? stored
      : parseTheme(document.documentElement.getAttribute('data-theme'));
  } catch {
    return DEFAULT_THEME;
  }
};

export const applyThemeToDOM = (targetTheme: Theme) => {
  document.documentElement.setAttribute('data-theme', targetTheme);
  document.documentElement.style.colorScheme = targetTheme;

  const themeColorMeta =
    document.querySelector('meta[name="theme-color"]:not([media])') ||
    document.querySelector('meta[name="theme-color"]');
  themeColorMeta?.setAttribute('content', THEME_COLORS[targetTheme]);
};

export const persistTheme = (targetTheme: Theme) => {
  try {
    localStorage.setItem(THEME_STORAGE_KEY, targetTheme);
  } catch {
    // ignore storage access restrictions
  }
};

export const canAnimateThemeChange = (): boolean =>
  typeof document.startViewTransition === 'function' &&
  !window.matchMedia(REDUCED_MOTION_QUERY).matches;

const isKeyboardOrigin = (x?: number, y?: number): boolean =>
  x === undefined || y === undefined || (x === 0 && y === 0);

/**
 * Pointer position for the ripple. Keyboard activations report (0, 0), so the
 * ripple is centered on the trigger element (or the viewport) instead.
 */
function resolveRippleOrigin(event?: PointerLike): { x: number; y: number } {
  let { clientX: x, clientY: y } = event ?? {};

  if (isKeyboardOrigin(x, y) && event?.currentTarget) {
    const rect = (event.currentTarget as HTMLElement).getBoundingClientRect?.();
    if (rect) {
      x = rect.left + rect.width / 2;
      y = rect.top + rect.height / 2;
    }
  }

  return { x: x ?? window.innerWidth / 2, y: y ?? window.innerHeight / 2 };
}

export interface RippleGeometry {
  x: number;
  y: number;
  endRadius: number;
}

export function resolveRippleGeometry(event?: PointerLike): RippleGeometry {
  const { x, y } = resolveRippleOrigin(event);
  const endRadius = Math.hypot(
    Math.max(x, window.innerWidth - x),
    Math.max(y, window.innerHeight - y)
  );
  return { x, y, endRadius };
}

export function playCircularReveal({ x, y, endRadius }: RippleGeometry): void {
  document.documentElement.animate(
    {
      clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${endRadius}px at ${x}px ${y}px)`]
    },
    {
      duration: RIPPLE_DURATION_MS,
      easing: RIPPLE_EASING,
      pseudoElement: RIPPLE_PSEUDO_ELEMENT
    }
  );
}
