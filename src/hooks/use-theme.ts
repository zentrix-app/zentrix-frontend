'use client';

import { useCallback, useEffect, useState } from 'react';

export enum Theme {
  Light = 'light',
  Dark = 'dark'
}

export const THEME_STORAGE_KEY = 'zentrix-theme' as const;

const THEME_COLORS: Record<Theme, string> = {
  [Theme.Light]: '#f8fafc',
  [Theme.Dark]: '#0a1117'
};

const resolveInitialTheme = (): Theme => {
  if (typeof window === 'undefined') return Theme.Dark;
  try {
    const stored = localStorage.getItem(THEME_STORAGE_KEY);
    if (stored === Theme.Light || stored === Theme.Dark) return stored;
    return document.documentElement.getAttribute('data-theme') === Theme.Light
      ? Theme.Light
      : Theme.Dark;
  } catch {
    return Theme.Dark;
  }
};

const applyThemeToDOM = (targetTheme: Theme) => {
  document.documentElement.setAttribute('data-theme', targetTheme);
  document.documentElement.style.colorScheme = targetTheme;

  const themeColorMeta =
    document.querySelector('meta[name="theme-color"]:not([media])') ||
    document.querySelector('meta[name="theme-color"]');
  if (themeColorMeta) {
    themeColorMeta.setAttribute('content', THEME_COLORS[targetTheme]);
  }
};

export function useTheme() {
  const [theme, setThemeState] = useState<Theme>(resolveInitialTheme);

  useEffect(() => {
    const handleStorage = (e: StorageEvent) => {
      if (e.key === THEME_STORAGE_KEY) {
        const newTheme = e.newValue === Theme.Light ? Theme.Light : Theme.Dark;
        setThemeState(newTheme);
        applyThemeToDOM(newTheme);
      }
    };

    window.addEventListener('storage', handleStorage);
    return () => window.removeEventListener('storage', handleStorage);
  }, []);

  const toggleTheme = useCallback(
    (event?: React.MouseEvent | MouseEvent) => {
      if (typeof window === 'undefined') return;

      const nextTheme = theme === Theme.Dark ? Theme.Light : Theme.Dark;
      const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      const hasViewTransition = typeof document.startViewTransition === 'function';

      // Fallback: Instant switch for unsupported browsers or reduced motion preference
      if (!hasViewTransition || prefersReducedMotion) {
        applyThemeToDOM(nextTheme);
        setThemeState(nextTheme);
        try {
          localStorage.setItem(THEME_STORAGE_KEY, nextTheme);
        } catch {
          // ignore storage access restrictions
        }
        return;
      }

      // Circular ripple coordinates & max radius calculation
      // If triggered by keyboard (Enter/Space), clientX and clientY may be 0;
      // in that case, center ripple on the button instead of (0, 0)
      let x = event?.clientX;
      let y = event?.clientY;

      if ((x === undefined || y === undefined || (x === 0 && y === 0)) && event?.currentTarget) {
        const rect = (event.currentTarget as HTMLElement).getBoundingClientRect?.();
        if (rect) {
          x = rect.left + rect.width / 2;
          y = rect.top + rect.height / 2;
        }
      }

      const finalX = x ?? window.innerWidth / 2;
      const finalY = y ?? window.innerHeight / 2;
      const endRadius = Math.hypot(
        Math.max(finalX, window.innerWidth - finalX),
        Math.max(finalY, window.innerHeight - finalY)
      );

      const transition = document.startViewTransition(() => {
        applyThemeToDOM(nextTheme);
        setThemeState(nextTheme);
        try {
          localStorage.setItem(THEME_STORAGE_KEY, nextTheme);
        } catch {
          // ignore storage access restrictions
        }
      });

      transition.ready
        .then(() => {
          document.documentElement.animate(
            {
              clipPath: [
                `circle(0px at ${finalX}px ${finalY}px)`,
                `circle(${endRadius}px at ${finalX}px ${finalY}px)`
              ]
            },
            {
              duration: 450,
              easing: 'cubic-bezier(0.4, 0, 0.2, 1)',
              pseudoElement: '::view-transition-new(root)'
            }
          );
        })
        .catch(() => {
          // Fallback if animation promise rejects
        });
    },
    [theme]
  );

  return {
    theme,
    isDark: theme === Theme.Dark,
    toggleTheme
  };
}
