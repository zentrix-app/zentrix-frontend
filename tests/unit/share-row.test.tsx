import { describe, expect, it } from 'bun:test';
import { renderToStaticMarkup } from 'react-dom/server';
import { ShareRow } from '@/features/network/components/share-row';

const textOf = (from: number, to: number) =>
  renderToStaticMarkup(<ShareRow label='' from={from} to={to} />).replace(/<[^>]*>/g, '');

describe('deal preview row', () => {
  it('shows only the amount while the rate is unchanged', () => {
    expect(textOf(400, 400)).toBe('400');
  });

  it('shows the old amount, the new one and the difference', () => {
    expect(textOf(400, 350)).toBe('400 → 350 (−50)');
    expect(textOf(600, 650)).toBe('600 → 650 (+50)');
  });
});
