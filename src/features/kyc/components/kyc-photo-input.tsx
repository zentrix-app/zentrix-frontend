'use client';

import * as React from 'react';
import { useTranslations } from 'next-intl';

import { Icons } from '@/components/icons';
import { fieldAria } from '@/components/zentrix/form-field';
import { zText } from '@/components/zentrix/primitives';
import { cn } from '@/lib/utils';
import { KYC_PHOTO_TYPES } from '../constants';

interface KycPhotoInputProps {
  id: string;
  label: string;
  photo: File | null;
  error: string | null;
  disabled: boolean;
  onChange: (photo: File | null) => void;
}

function usePreviewUrl(photo: File | null): string | null {
  const [url, setUrl] = React.useState<string | null>(null);
  React.useEffect(() => {
    if (!photo) {
      setUrl(null);
      return;
    }
    const next = URL.createObjectURL(photo);
    setUrl(next);
    return () => URL.revokeObjectURL(next);
  }, [photo]);
  return url;
}

export function KycPhotoInput({ id, label, photo, error, disabled, onChange }: KycPhotoInputProps) {
  const t = useTranslations('kyc.form');
  const preview = usePreviewUrl(photo);

  return (
    <div className='min-w-0'>
      <span className={zText.label}>{label}</span>
      <label
        htmlFor={id}
        className={cn(
          'border-z-line2 bg-z-sunken hover:border-z-primary-line focus-within:outline-z-primary relative flex h-36 cursor-pointer flex-col items-center justify-center gap-2 overflow-hidden rounded-[14px] border border-dashed text-center focus-within:outline-2',
          error && 'border-z-down',
          disabled && 'pointer-events-none opacity-60'
        )}
      >
        <input
          id={id}
          type='file'
          accept={KYC_PHOTO_TYPES.join(',')}
          disabled={disabled}
          aria-label={label}
          className='sr-only'
          {...fieldAria(id, error)}
          onChange={(e) => {
            const [file] = e.target.files ?? [];
            if (file) onChange(file);
            // Lets the same file be picked again after an error
            e.target.value = '';
          }}
        />
        {preview ? (
          <>
            {/* A local blob: URL, which next/image cannot load */}
            {/* oxlint-disable-next-line next/no-img-element */}
            <img src={preview} alt='' className='absolute inset-0 size-full object-cover' />
            <span className='absolute inset-x-0 bottom-0 truncate bg-black/70 px-2 py-1.5 text-[12px] font-semibold text-white'>
              {t('replacePhoto')}
            </span>
          </>
        ) : (
          <>
            <Icons.upload size={20} className='text-z-muted' />
            <span className='text-z-text2 px-3 text-[13px] font-medium'>{t('choosePhoto')}</span>
          </>
        )}
      </label>
      {error && (
        <div id={`${id}-error`} role='alert' className='text-z-down-text mt-2 text-[12px]'>
          {error}
        </div>
      )}
    </div>
  );
}
