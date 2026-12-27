'use client';

import * as React from 'react';

import { cn } from '@/lib/utils';

export interface FlowTooltipLine {
  label: string;
  value: string;
  tone?: 'down' | 'strong';
}

export interface FlowTooltip {
  title: string;
  lines: FlowTooltipLine[];
}

interface FlowHoverProps {
  tooltips: Record<string, FlowTooltip>;
  children: React.ReactNode;
}

interface HoverState {
  key: string;
  x: number;
  y: number;
}

// Highlights the hovered flow (elements tagged data-flow-key / data-flow) and dims the rest
export function FlowHover({ tooltips, children }: FlowHoverProps) {
  const scope = `flow-${React.useId().replace(/[^a-zA-Z0-9_-]/g, '')}`;
  const [hover, setHover] = React.useState<HoverState | null>(null);

  const onPointerMove = (e: React.PointerEvent<HTMLDivElement>): void => {
    const target = (e.target as Element).closest('[data-flow-key]');
    const key = target?.getAttribute('data-flow-key');
    if (!key || !tooltips[key]) {
      setHover(null);
      return;
    }
    const box = e.currentTarget.getBoundingClientRect();
    setHover({ key, x: e.clientX - box.left, y: e.clientY - box.top });
  };

  const tip = hover ? tooltips[hover.key] : null;
  // Flip to the left of the cursor near the right edge
  const flip = hover !== null && hover.x > 560;

  return (
    <div
      className={cn(scope, 'relative')}
      onPointerMove={onPointerMove}
      onPointerLeave={() => setHover(null)}
    >
      <style>
        {`.${scope} [data-flow]{transition:opacity .15s ease}` +
          (hover ? `.${scope} [data-flow]:not([data-flow~="${hover.key}"]){opacity:.22}` : '') +
          `.${scope} [data-flow-key]{cursor:pointer}`}
      </style>
      {children}
      {hover && tip && (
        <div
          className='bg-z-surface border-z-line shadow-z-pop pointer-events-none absolute z-10 min-w-[190px] rounded-xl border px-3 py-2 whitespace-nowrap'
          style={{
            top: hover.y + 14,
            left: flip ? undefined : hover.x + 14,
            right: flip ? `calc(100% - ${hover.x - 14}px)` : undefined
          }}
        >
          <div className='text-[13px] font-semibold'>{tip.title}</div>
          <div className='mt-1 flex flex-col gap-0.5'>
            {tip.lines.map((line) => (
              <div
                key={line.label}
                className='flex items-baseline justify-between gap-4 text-[12px]'
              >
                <span className='text-z-muted'>{line.label}</span>
                <span
                  className={cn(
                    'num',
                    line.tone === 'down' && 'text-z-down-text',
                    line.tone === 'strong' && 'font-bold'
                  )}
                >
                  {line.value}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
