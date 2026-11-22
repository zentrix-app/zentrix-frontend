'use client';

import * as React from 'react';
import { gsap } from 'gsap';
import { useGSAP } from '@gsap/react';

import { formatAmount, formatSigned } from '@/lib/format-number';
import { cn } from '@/lib/utils';

gsap.registerPlugin(useGSAP);
gsap.defaults({ ease: 'power3.out', duration: 0.6 });

export const MOTION_OK = '(prefers-reduced-motion: no-preference)';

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
        const wipes = root.querySelectorAll('[data-motion-wipe]');
        if (wipes.length) {
          tl.fromTo(
            wipes,
            { autoAlpha: 0, scale: 0.98 },
            {
              autoAlpha: 1,
              scale: 1,
              duration: 0.45,
              ease: 'power2.out',
              stagger: 0.05,
              clearProps: 'opacity,visibility,transform'
            },
            0.15
          );
        }
        const bars = root.querySelectorAll('[data-motion-bar]');
        if (bars.length) {
          tl.fromTo(
            bars,
            { scaleX: 0 },
            {
              scaleX: 1,
              duration: 0.9,
              ease: 'power2.out',
              stagger: 0.03,
              clearProps: 'transform'
            },
            0.3
          );
        }
      });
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

/* ---------- Number count-up ---------- */

export type CountUpFormat = 'amount' | 'signed' | 'integer';

function formatValue(value: number, format: CountUpFormat, digits: number): string {
  if (format === 'integer') return Math.round(value).toLocaleString('en-US');
  if (format === 'signed') return formatSigned(value, digits);
  // Keep the true minus sign used across the portal
  return value < 0 ? `−${formatAmount(-value, digits)}` : formatAmount(value, digits);
}

export interface CountUpProps {
  value: number;
  format?: CountUpFormat;
  digits?: number;
  duration?: number;
  className?: string;
}

export function CountUp({
  value,
  format = 'amount',
  digits = 2,
  duration = 1.1,
  className
}: CountUpProps) {
  const ref = React.useRef<HTMLSpanElement>(null);
  const shown = React.useRef(0);

  useGSAP(
    () => {
      const el = ref.current;
      if (!el) return;
      const mm = gsap.matchMedia();
      mm.add(MOTION_OK, () => {
        const state = { v: shown.current };
        gsap.to(state, {
          v: value,
          duration,
          ease: 'power2.out',
          onUpdate: () => {
            shown.current = state.v;
            el.textContent = formatValue(state.v, format, digits);
          },
          onComplete: () => {
            shown.current = value;
          }
        });
        return () => {
          el.textContent = formatValue(value, format, digits);
        };
      });
      return () => mm.revert();
    },
    { dependencies: [value, format, digits], revertOnUpdate: true }
  );

  return (
    <span ref={ref} className={cn('num', className)}>
      {formatValue(value, format, digits)}
    </span>
  );
}

// Counts up a pre-formatted number string like "4,812.36", "198" or "−6.00"
const NUMBER_TEXT = /^([+\u2212-]?)(\d{1,3}(?:,\d{3})*|\d+)(?:\.(\d+))?$/;

export function AutoCount({ text, className }: { text: string; className?: string }) {
  const m = NUMBER_TEXT.exec(text.trim());
  if (!m) return <span className={className}>{text}</span>;
  const sign = m[1] === '-' || m[1] === '\u2212' ? -1 : 1;
  const value = sign * Number(`${m[2].replace(/,/g, '')}.${m[3] ?? '0'}`);
  const digits = m[3]?.length ?? 0;
  const format: CountUpFormat = m[1] === '+' ? 'signed' : digits === 0 ? 'integer' : 'amount';
  return <CountUp value={value} format={format} digits={digits} className={className} />;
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

export { gsap, useGSAP };
