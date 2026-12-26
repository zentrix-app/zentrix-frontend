'use client';

import * as React from 'react';
import { createPortal } from 'react-dom';
import { useMessages, useTranslations } from 'next-intl';

import { ZButton } from '@/components/zentrix/primitives';
import { createCopyMatcher } from '../copy-matcher';
import { describeElement, findElementAt } from '../element-target';
import { readPageLocation } from '../page-location';
import type { FeedbackTarget } from '../types';

const CANCEL_KEY = 'Escape';
// Disabled buttons ignore the pointer, but a greyed-out button is worth reporting
const PICK_DISABLED_CSS = ':disabled { pointer-events: auto !important; }';

interface ElementPickerProps {
  onPick: (target: FeedbackTarget) => void;
  onCancel: () => void;
}

/** Covers the page so a click selects an element instead of activating it. */
export function ElementPicker({ onPick, onCancel }: ElementPickerProps) {
  const t = useTranslations('feedback.picker');
  const messages = useMessages();
  const [box, setBox] = React.useState<DOMRect | null>(null);

  React.useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === CANCEL_KEY) onCancel();
    };
    // The box is in viewport coordinates, so it is wrong as soon as anything scrolls
    const clearBox = () => setBox(null);
    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('scroll', clearBox, true);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('scroll', clearBox, true);
    };
  }, [onCancel]);

  const handleMove = ({ clientX, clientY }: React.PointerEvent) =>
    setBox(findElementAt(clientX, clientY)?.getBoundingClientRect() ?? null);

  const handleClick = ({ clientX, clientY }: React.MouseEvent) => {
    const element = findElementAt(clientX, clientY);
    if (!element) return;
    onPick({
      element: describeElement(element, createCopyMatcher(messages)),
      page: readPageLocation()
    });
  };

  return createPortal(
    <div data-feedback-picker>
      <style>{PICK_DISABLED_CSS}</style>
      <button
        type='button'
        // Picking needs a pointer position; the keyboard gets the cancel button and Escape
        tabIndex={-1}
        aria-label={t('hint')}
        className='fixed inset-0 z-50 cursor-crosshair'
        onPointerMove={handleMove}
        onClick={handleClick}
      />
      {box && (
        <div
          className='border-z-primary bg-z-primary-soft pointer-events-none fixed z-50 rounded-md border-2'
          style={{ left: box.left, top: box.top, width: box.width, height: box.height }}
        />
      )}
      <div
        role='status'
        className='border-z-line bg-z-surface text-z-fg shadow-z-pop pointer-events-none fixed bottom-[calc(4.5rem+env(safe-area-inset-bottom))] left-1/2 z-50 flex w-max max-w-[calc(100vw-2rem)] -translate-x-1/2 items-center gap-3 rounded-2xl border py-2 pr-2 pl-4 text-[13px] min-[901px]:bottom-6'
      >
        <span>{t('hint')}</span>
        <ZButton size='sm' className='pointer-events-auto' onClick={onCancel}>
          {t('cancel')}
        </ZButton>
      </div>
    </div>,
    document.body
  );
}
