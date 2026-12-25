'use client';

import * as React from 'react';

import { cn } from '@/lib/utils';
import { gsap, MOTION_OK, useGSAP } from './motion';

export interface ZSegmentOption<T extends string> {
  value: T;
  label: React.ReactNode;
}

export interface ZSegmentedProps<T extends string> {
  value: T;
  onValueChange: (value: T) => void;
  options: ZSegmentOption<T>[];
  ariaLabel: string;
  className?: string;
}

export function ZSegmented<T extends string>({
  value,
  onValueChange,
  options,
  ariaLabel,
  className
}: ZSegmentedProps<T>) {
  const root = React.useRef<HTMLDivElement>(null);
  const pill = React.useRef<HTMLSpanElement>(null);
  // Until measured, the active button paints its own background (SSR / first frame)
  const [ready, setReady] = React.useState(false);
  const animate = React.useRef(false);

  const place = React.useCallback((withMotion: boolean) => {
    const container = root.current;
    const indicator = pill.current;
    const active = container?.querySelector<HTMLElement>('[aria-pressed="true"]');
    if (!container || !indicator || !active) return;
    const to = { x: active.offsetLeft, width: active.offsetWidth };
    const reduce = !window.matchMedia(MOTION_OK).matches;
    if (withMotion && !reduce) {
      gsap.to(indicator, { ...to, duration: 0.38, ease: 'power3.out', overwrite: true });
    } else {
      gsap.set(indicator, to);
    }
  }, []);

  useGSAP(
    () => {
      place(animate.current);
      animate.current = true;
      setReady(true);
    },
    { dependencies: [value, options.length], scope: root }
  );

  // Labels can change width (counts, locale)
  React.useEffect(() => {
    const container = root.current;
    if (!container || typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(() => place(false));
    ro.observe(container);
    return () => ro.disconnect();
  }, [place]);

  return (
    <div
      ref={root}
      role='group'
      aria-label={ariaLabel}
      className={cn(
        'border-z-line bg-z-surface relative inline-flex gap-0.5 rounded-xl border p-1',
        className
      )}
    >
      <span
        ref={pill}
        aria-hidden='true'
        className={cn(
          'bg-z-surface2 pointer-events-none absolute top-1 bottom-1 left-0 rounded-[9px]',
          !ready && 'opacity-0'
        )}
      />
      {options.map((opt) => {
        const on = opt.value === value;
        return (
          <button
            key={opt.value}
            type='button'
            aria-pressed={on}
            onClick={() => onValueChange(opt.value)}
            className={cn(
              'relative z-[1] h-8 pointer-coarse:h-9 pointer-coarse:after:absolute pointer-coarse:after:inset-x-0 pointer-coarse:after:-inset-y-1 shrink-0 cursor-pointer rounded-[9px] border-0 bg-transparent px-3.5 text-[13px] font-medium transition-colors duration-200',
              on ? 'text-z-fg font-semibold' : 'text-z-muted hover:text-z-fg',
              on && !ready && 'bg-z-surface2'
            )}
          >
            {opt.label}
          </button>
        );
      })}
    </div>
  );
}
