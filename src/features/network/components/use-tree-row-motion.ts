import * as React from 'react';
import { gsap, MOTION_OK, useGSAP } from '@/components/zentrix/motion';
import type { TreeRow } from '../tree';

const ROW_ENTER_DURATION = 0.3;
const ROW_ENTER_OFFSET_Y = -6;
const ROW_STAGGER_MAX = 0.3;
const ROW_STAGGER_STEP = 0.035;

// Rows that just appeared stagger in
export function useTreeRowMotion(
  listRef: React.RefObject<HTMLDivElement | null>,
  rows: TreeRow[],
  needle: string
): void {
  const prevRows = React.useRef<Set<string> | null>(null);
  const prevNeedle = React.useRef(needle);
  const rowKey = rows.map((r) => r.id).join('|');

  useGSAP(
    () => {
      const list = listRef.current;
      const before = prevRows.current;
      const searching = prevNeedle.current !== needle;
      prevRows.current = new Set(rows.map((r) => r.id));
      prevNeedle.current = needle;
      // Typing re-filters the whole list; animating that would only be noise
      if (!list || !before || searching) return;
      const fresh = rows
        .filter((r) => !before.has(r.id))
        .map((r) => list.querySelector<HTMLElement>(`[data-row-id="${CSS.escape(r.id)}"]`))
        .filter((el): el is HTMLElement => el !== null);
      if (!fresh.length) return;
      const mm = gsap.matchMedia();
      mm.add(MOTION_OK, () => {
        gsap.fromTo(
          fresh,
          { autoAlpha: 0, y: ROW_ENTER_OFFSET_Y },
          {
            autoAlpha: 1,
            y: 0,
            duration: ROW_ENTER_DURATION,
            ease: 'power2.out',
            stagger: { amount: Math.min(ROW_STAGGER_MAX, fresh.length * ROW_STAGGER_STEP) },
            clearProps: 'opacity,visibility,transform'
          }
        );
      });
      return () => mm.revert();
    },
    { dependencies: [rowKey], revertOnUpdate: true }
  );
}
