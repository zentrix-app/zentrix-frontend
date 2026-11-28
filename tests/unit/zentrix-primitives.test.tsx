import React from 'react';
import { describe, expect, it } from 'bun:test';
import { renderToStaticMarkup } from 'react-dom/server';
import * as primitives from '@/components/zentrix/primitives';
import * as motion from '@/components/zentrix/motion';
import {
  ZAvatar,
  ZBar,
  ZButton,
  ZCard,
  ZCardHeader,
  ZGrid,
  ZIconButton,
  ZIconTile,
  ZKv,
  ZNote,
  ZPill,
  ZTable,
  ZTd,
  ZTh,
  zButtonVariants,
  zCountBadge,
  zFieldClass,
  zSpan,
  zText
} from '@/components/zentrix/primitives';
import { AutoCount, CountUp } from '@/components/zentrix/motion';

const PRIMITIVE_EXPORTS = [
  'ZGrid',
  'zSpan',
  'ZCard',
  'ZCardHeader',
  'ZCardBody',
  'zText',
  'ZPill',
  'ZDot',
  'zCountBadge',
  'zButtonVariants',
  'ZButton',
  'ZIconButton',
  'ZSegmented',
  'ZAvatar',
  'ZIconTile',
  'ZBar',
  'ZKv',
  'ZTable',
  'ZTh',
  'ZTd',
  'zFieldClass',
  'ZNote'
];
const MOTION_EXPORTS = [
  'MOTION_OK',
  'MotionMain',
  'CountUp',
  'AutoCount',
  'MotionSwap',
  'usePop',
  'gsap',
  'useGSAP'
];

describe('zentrix primitives characterization', () => {
  it('keeps export surfaces', () => {
    for (const key of PRIMITIVE_EXPORTS) {
      expect((primitives as Record<string, unknown>)[key]).toBeDefined();
    }
    for (const key of MOTION_EXPORTS) {
      expect((motion as Record<string, unknown>)[key]).toBeDefined();
    }
    expect(motion.MOTION_OK).toBe('(prefers-reduced-motion: no-preference)');
  });

  it('renders grid, spans and cards', () => {
    expect(renderToStaticMarkup(<ZGrid />)).toContain('data-motion-grid=""');
    expect(zSpan(8)).toBe('col-span-12 min-[1181px]:col-span-8');
    expect(zSpan()).toContain('min-[1181px]:col-span-12');
    const html = renderToStaticMarkup(
      <ZCard tint span={4}>
        <ZCardHeader title='Title' action={<b>go</b>} />
      </ZCard>
    );
    expect(html).toContain('rounded-[20px]');
    expect(html).toContain('border-z-primary-line');
    expect(html).toContain('min-[1181px]:col-span-4');
    expect(html).toContain('<h2');
    expect(zText.eyebrow).toContain('text-z-muted');
  });

  it('renders pills, avatars, tiles, bars', () => {
    expect(
      renderToStaticMarkup(
        <ZPill tone='up' dot>
          x
        </ZPill>
      )
    ).toContain('bg-z-up-soft');
    expect(renderToStaticMarkup(<ZPill dot>x</ZPill>)).toContain('size-1.5');
    expect(renderToStaticMarkup(<ZAvatar initials='AB' tone={3} size='sm' />)).toContain(
      'bg-z-av3-bg'
    );
    expect(renderToStaticMarkup(<ZIconTile tone='warn' size='sm' />)).toContain('rounded-[10px]');
    const bar = renderToStaticMarkup(<ZBar value={150} />);
    expect(bar).toContain('width:100%');
    expect(renderToStaticMarkup(<ZBar value={-5} />)).toContain('width:0%');
    expect(zCountBadge).toContain('bg-z-badge');
  });

  it('renders buttons with default type', () => {
    expect(renderToStaticMarkup(<ZButton variant='primary'>Go</ZButton>)).toContain(
      'type="button"'
    );
    expect(renderToStaticMarkup(<ZIconButton />)).toContain('type="button"');
    expect(zButtonVariants({ size: 'lg' })).toContain('h-12');
  });

  it('renders data helpers', () => {
    expect(renderToStaticMarkup(<ZKv label='L' value='V' />)).toContain('first:border-t-0');
    const table = renderToStaticMarkup(
      <ZTable wrapperClassName='w'>
        <tbody>
          <tr>
            <ZTh align='right'>h</ZTh>
            <ZTd align='right'>d</ZTd>
          </tr>
        </tbody>
      </ZTable>
    );
    expect(table).toContain('overflow-x-auto w');
    expect(table).toContain('text-right');
    expect(table).toContain('num text-right');
    expect(zFieldClass).toContain('h-11');
    expect(renderToStaticMarkup(<ZNote>n</ZNote>)).toContain('bg-z-sunken');
  });

  it('renders count-up text server-side', () => {
    expect(renderToStaticMarkup(<CountUp value={1234.5} />)).toContain('1,234.50');
    expect(renderToStaticMarkup(<CountUp value={-6} format='amount' digits={2} />)).toContain(
      '−6.00'
    );
    expect(renderToStaticMarkup(<CountUp value={1234.4} format='integer' />)).toContain('1,234');
    expect(renderToStaticMarkup(<AutoCount text='4,812.36' />)).toContain('4,812.36');
    expect(renderToStaticMarkup(<AutoCount text='198' />)).toContain('198');
    expect(renderToStaticMarkup(<AutoCount text='n/a' />)).toContain('n/a');
  });
});
