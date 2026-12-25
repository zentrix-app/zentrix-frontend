'use client';

import { useCallback, useEffect, useState } from 'react';
import {
  Theme,
  THEME_STORAGE_KEY,
  applyThemeToDOM,
  canAnimateThemeChange,
  persistTheme,
  playCircularReveal,
  resolveInitialTheme,
  resolveRippleGeometry
} from './theme-core';

export { Theme, THEME_STORAGE_KEY };

// Same-tab instances; the storage event only reaches other tabs
const themeListeners = new Set<(theme: Theme) => void>();

export function useTheme() {
  const [theme, setThemeState] = useState<Theme>(resolveInitialTheme);

  useEffect(() => {
    const handleStorage = (e: StorageEvent) => {
      if (e.key !== THEME_STORAGE_KEY) return;
      const newTheme = e.newValue === Theme.Light ? Theme.Light : Theme.Dark;
      setThemeState(newTheme);
      applyThemeToDOM(newTheme);
    };

    window.addEventListener('storage', handleStorage);
    themeListeners.add(setThemeState);
    return () => {
      window.removeEventListener('storage', handleStorage);
      themeListeners.delete(setThemeState);
    };
  }, []);

  const toggleTheme = useCallback(
    (event?: React.MouseEvent | MouseEvent) => {
      if (typeof window === 'undefined') return;

      const nextTheme = theme === Theme.Dark ? Theme.Light : Theme.Dark;
      const commit = () => {
        applyThemeToDOM(nextTheme);
        themeListeners.forEach((notify) => notify(nextTheme));
        persistTheme(nextTheme);
      };

      // Fallback: instant switch for unsupported browsers or reduced motion preference
      if (!canAnimateThemeChange()) return commit();

      const ripple = resolveRippleGeometry(event);
      document
        .startViewTransition(commit)
        .ready.then(() => playCircularReveal(ripple))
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
