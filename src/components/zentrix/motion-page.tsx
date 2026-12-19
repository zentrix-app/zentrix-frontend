'use client';

import * as React from 'react';

import { MOTION_OK, gsap, useGSAP } from './motion-core';

/* ---------- Page entrance ---------- */

// Direct children animate in order; a [data-motion-grid] child contributes its cells instead
function revealTargets(root: HTMLElement): HTMLElement[] {
  const out: HTMLElement[] = [];
  for (const child of Array.from(root.children) as HTMLElement[]) {
    if (child.hasAttribute('data-motion-grid')) {
      out.push(...(Array.from(child.children) as HTMLElement[]));
    } else {
      out.push(child);
    }
  }
  return out;
}

export interface MotionMainProps extends React.HTMLAttributes<HTMLElement> {
  children: React.ReactNode;
}

export function MotionMain({ className, children, ...props }: MotionMainProps) {
  const ref = React.useRef<HTMLElement>(null);

  useGSAP(
    () => {
      const root = ref.current;
      if (!root) return;
      const mm = gsap.matchMedia();
      mm.add(MOTION_OK, () => {
        const items = revealTargets(root);
        const tl = gsap.timeline({ defaults: { ease: 'power2.out' } });
        tl.fromTo(
          items,
          { autoAlpha: 0.7 },
          { autoAlpha: 1, duration: 0.25, stagger: 0.02, clearProps: 'opacity,visibility' }
        );
      });
      // [data-motion-wipe]/[data-motion-bar] animate in CSS off data-motion-ready (zentrix.css)
      root.setAttribute('data-motion-ready', '');
      return () => mm.revert();
    },
    { scope: ref }
  );

  return (
    <main ref={ref} data-motion-main='' className={className} {...props}>
      {children}
    </main>
  );
}

/* ---------- Content swap (tabs, filters) ---------- */

export interface MotionSwapProps extends React.HTMLAttributes<HTMLDivElement> {
  swapKey: string;
  children: React.ReactNode;
}

// Fades the new content in whenever swapKey changes; first render is left to the page entrance
export function MotionSwap({ swapKey, children, ...props }: MotionSwapProps) {
  const ref = React.useRef<HTMLDivElement>(null);
  const first = React.useRef(true);
  useGSAP(
    () => {
      if (first.current) {
        first.current = false;
        return;
      }
      const root = ref.current;
      if (!root) return;
      const mm = gsap.matchMedia();
      mm.add(MOTION_OK, () => {
        // Table rows when present, otherwise the direct children
        const rows = root.querySelectorAll('tbody > tr');
        const items = rows.length ? rows : root.children;
        gsap.fromTo(
          items.length ? items : root,
          { autoAlpha: 0, y: 8 },
          { autoAlpha: 1, y: 0, duration: 0.35, stagger: 0.025, clearProps: 'transform' }
        );
      });
      return () => mm.revert();
    },
    { dependencies: [swapKey], scope: ref }
  );
  return (
    <div ref={ref} {...props}>
      {children}
    </div>
  );
}

/* ---------- Small helpers ---------- */

// Pops an element whenever `trigger` changes (badges, counters)
export function usePop<T extends HTMLElement>(trigger: unknown): React.RefObject<T | null> {
  const ref = React.useRef<T>(null);
  const first = React.useRef(true);
  useGSAP(
    () => {
      if (first.current) {
        first.current = false;
        return;
      }
      if (!ref.current) return;
      const mm = gsap.matchMedia();
      mm.add(MOTION_OK, () => {
        gsap.fromTo(
          ref.current,
          { scale: 0.6 },
          { scale: 1, duration: 0.45, ease: 'back.out(3)', clearProps: 'transform' }
        );
      });
      return () => mm.revert();
    },
    { dependencies: [trigger] }
  );
  return ref;
}
