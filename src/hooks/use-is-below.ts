import * as React from 'react';

/** True when the viewport is narrower than `width` px; false during server render. */
export function useIsBelow(width: number): boolean {
  const query = `(max-width: ${width - 1}px)`;
  const subscribe = React.useCallback(
    (onChange: () => void) => {
      const mql = window.matchMedia(query);
      mql.addEventListener('change', onChange);
      return () => mql.removeEventListener('change', onChange);
    },
    [query]
  );
  return React.useSyncExternalStore(
    subscribe,
    () => window.matchMedia(query).matches,
    () => false
  );
}
