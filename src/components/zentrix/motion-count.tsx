'use client';

import * as React from 'react';

import { formatAmount, formatSigned } from '@/lib/format-number';
import { cn } from '@/lib/utils';
import { MOTION_OK, gsap, useGSAP } from './motion-core';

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
