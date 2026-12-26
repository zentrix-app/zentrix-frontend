'use client';

import { useTranslations } from 'next-intl';

import { Icons } from '@/components/icons';
import { ZButton } from '@/components/zentrix/primitives';
import { PLACEHOLDER_REGEX } from '../copy-matcher';
import type { PageLocation, PickedElement } from '../types';

const HIDDEN_VALUE = '…';

interface FeedbackLocationFieldProps {
  page: PageLocation;
  element?: PickedElement;
  onPick: () => void;
  onClear: () => void;
}

/** Shows which page the feedback is about and lets the user point at one element on it. */
export function FeedbackLocationField({
  page,
  element,
  onPick,
  onClear
}: FeedbackLocationFieldProps) {
  const t = useTranslations('feedback.location');
  const details = [element?.label?.text, element?.column?.text, element?.section?.text]
    .filter((text, index, all) => text && all.indexOf(text) === index)
    .map((text) => text?.replace(PLACEHOLDER_REGEX, HIDDEN_VALUE));

  return (
    <div className='border-z-line flex flex-wrap items-center gap-x-3 gap-y-2 rounded-xl border px-3 py-2.5 text-[13px]'>
      <div className='min-w-0 flex-[1_1_180px]'>
        <div className='truncate'>{t('page', { title: page.title })}</div>
        <div className='text-z-muted truncate text-[12px]' aria-live='polite'>
          {element ? [t(`types.${element.type}`), ...details].join(' · ') : t('nothingPicked')}
        </div>
      </div>
      <div className='flex gap-2'>
        {element && (
          <ZButton size='sm' onClick={onClear}>
            {t('clear')}
          </ZButton>
        )}
        <ZButton size='sm' onClick={onPick}>
          <Icons.crosshair size={14} />
          {t(element ? 'pickAgain' : 'pick')}
        </ZButton>
      </div>
    </div>
  );
}
