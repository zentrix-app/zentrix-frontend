'use client';

import * as React from 'react';
import { CHART_MOUNT_DELAY_MS } from '../constants';

const ARROW_STEP: Record<string, number> = { ArrowLeft: -1, ArrowRight: 1 };

/** Pointer and keyboard tracking for the commission chart; hover falls back to the peak. */
export function useChartHover(pointCount: number, peakIndex: number) {
  const rafRef = React.useRef<number | null>(null);
  const [hoverIndex, setHoverIndex] = React.useState<number | null>(null);
  const [isMounted, setIsMounted] = React.useState(false);
  const activeIndex = hoverIndex ?? peakIndex;

  const cancelFrame = React.useCallback(() => {
    if (rafRef.current === null) return;
    cancelAnimationFrame(rafRef.current);
    rafRef.current = null;
  }, []);

  // requestAnimationFrame-throttled pointer tracking avoids lag and frame drops
  const onPointerMove = React.useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      const box = e.currentTarget.getBoundingClientRect();
      const clientX = e.clientX;
      cancelFrame();
      rafRef.current = requestAnimationFrame(() => {
        const ratio = Math.min(1, Math.max(0, (clientX - box.left) / box.width));
        const nextIndex = Math.round(ratio * (pointCount - 1));
        setHoverIndex((prev) => (prev === nextIndex ? prev : nextIndex));
      });
    },
    [pointCount, cancelFrame]
  );

  const onPointerLeave = React.useCallback(() => {
    cancelFrame();
    setHoverIndex(null);
  }, [cancelFrame]);

  const onKeyDown = (e: React.KeyboardEvent<HTMLDivElement>): void => {
    const step = ARROW_STEP[e.key];
    if (step === undefined) return;
    e.preventDefault();
    setHoverIndex(Math.min(pointCount - 1, Math.max(0, activeIndex + step)));
  };

  React.useEffect(() => {
    const timer = setTimeout(() => setIsMounted(true), CHART_MOUNT_DELAY_MS);
    return () => {
      clearTimeout(timer);
      cancelFrame();
    };
  }, [cancelFrame]);

  return { hoverIndex, isMounted, activeIndex, onPointerMove, onPointerLeave, onKeyDown };
}
