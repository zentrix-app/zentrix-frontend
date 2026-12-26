'use client';

import * as React from 'react';
import { flushSync } from 'react-dom';
import { useParams } from 'next/navigation';

/** Reveals a section that may be collapsed when the URL hash points at it, then scrolls to it. */
export function useHashTarget(id: string, reveal: () => void): void {
  // Changes on every navigation, including a link that only changes the hash
  const params = useParams();
  const showTarget = React.useEffectEvent(() => {
    if (window.location.hash !== `#${id}`) return 0;
    return requestAnimationFrame(() => {
      // Rendered first: the browser cannot scroll to a hidden element
      flushSync(reveal);
      document.getElementById(id)?.scrollIntoView();
    });
  });

  React.useEffect(() => {
    let frame = showTarget();
    const onHashChange = () => {
      frame = showTarget();
    };
    window.addEventListener('hashchange', onHashChange);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('hashchange', onHashChange);
    };
  }, [params]);
}
