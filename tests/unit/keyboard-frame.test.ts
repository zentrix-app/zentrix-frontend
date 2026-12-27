import { describe, expect, it } from 'bun:test';
import { keyboardFrame } from '@/hooks/use-keyboard-frame';

const LAYOUT_HEIGHT = 800;

describe('keyboardFrame', () => {
  it('returns the area above an open keyboard, moved with the scrolled viewport', () => {
    expect(keyboardFrame({ height: 460.4, offsetTop: 20.6, scale: 1 }, LAYOUT_HEIGHT)).toEqual({
      top: 21,
      height: 460
    });
  });

  it.each([
    ['nothing covers the page', { height: 800, offsetTop: 0, scale: 1 }],
    ['only a browser toolbar shrinks the page', { height: 720, offsetTop: 0, scale: 1 }],
    ['the page is pinch-zoomed', { height: 400, offsetTop: 100, scale: 2 }],
    ['the browser has no visual viewport', null]
  ])('leaves the panel alone when %s', (_, visible) => {
    expect(keyboardFrame(visible, LAYOUT_HEIGHT)).toBeNull();
  });
});
