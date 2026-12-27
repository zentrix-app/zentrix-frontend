import * as React from 'react';

// Browser toolbars also shrink the visible area, but by less than any on-screen keyboard
const MIN_KEYBOARD_HEIGHT = 120;
// Pinch zoom shrinks the visible area too
const MAX_UNZOOMED_SCALE = 1.01;

export interface KeyboardFrame {
  top: number;
  height: number;
}

type VisibleArea = Pick<VisualViewport, 'height' | 'offsetTop' | 'scale'>;

/** The area left above the on-screen keyboard, or null while no keyboard is open. */
export function keyboardFrame(
  visible: VisibleArea | null,
  layoutHeight: number
): KeyboardFrame | null {
  if (!visible || visible.scale > MAX_UNZOOMED_SCALE) return null;
  if (layoutHeight - visible.height < MIN_KEYBOARD_HEIGHT) return null;
  return { top: Math.round(visible.offsetTop), height: Math.round(visible.height) };
}

function measure(): KeyboardFrame | null {
  return keyboardFrame(window.visualViewport, document.documentElement.clientHeight);
}

function subscribe(onChange: () => void): () => void {
  const viewport = window.visualViewport;
  viewport?.addEventListener('resize', onChange);
  viewport?.addEventListener('scroll', onChange);
  return () => {
    viewport?.removeEventListener('resize', onChange);
    viewport?.removeEventListener('scroll', onChange);
  };
}

/** Lets a fixed panel stay above the keyboard, which `dvh` does not account for. */
export function useKeyboardFrame(): KeyboardFrame | null {
  const height = React.useSyncExternalStore(
    subscribe,
    () => measure()?.height ?? 0,
    () => 0
  );
  const top = React.useSyncExternalStore(
    subscribe,
    () => measure()?.top ?? 0,
    () => 0
  );
  return height > 0 ? { top, height } : null;
}
