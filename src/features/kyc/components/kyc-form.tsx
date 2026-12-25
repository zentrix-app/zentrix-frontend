'use client';

import * as React from 'react';
import { useLocale, useTranslations } from 'next-intl';

import { fieldAria, ZFormField, ZNativeSelect } from '@/components/zentrix/form-field';
import { ZButton, zFieldClass } from '@/components/zentrix/primitives';
import { cn } from '@/lib/utils';
import { COUNTRY_CODES, KYC_ID_TYPES, KYC_TEXT_MAX_LENGTH } from '../constants';
import type { KycField, KycIdType, KycPhotoField } from '../types';
import { latestBirthDate, needsBackPhoto } from '../validate';
import { KycPhotoInput } from './kyc-photo-input';
import { kycInputId, useKycForm } from './use-kyc-form';

type KycTextField = 'fullName' | 'birthDate' | 'idNumber';

const PHOTO_FIELDS: readonly KycPhotoField[] = ['idFront', 'idBack', 'selfie'];

function useCountryOptions(): Array<{ code: string; name: string }> {
  const locale = useLocale();
  return React.useMemo(() => {
    const names = new Intl.DisplayNames([locale], { type: 'region' });
    return COUNTRY_CODES.map((code) => ({ code, name: names.of(code) ?? code })).toSorted((a, b) =>
      a.name.localeCompare(b.name, locale)
    );
  }, [locale]);
}

export function KycForm() {
  const t = useTranslations('kyc.form');
  const { form, errors, clearError, isPending } = useKycForm();
  const countries = useCountryOptions();

  const errorText = (field: KycField) => {
    const error = errors[field];
    return error ? t(`errors.${error}`) : null;
  };
  // Props every text control shares
  const control = (field: KycField) => ({
    id: kycInputId(field),
    disabled: isPending,
    className: cn(zFieldClass, errors[field] && 'border-z-down'),
    ...fieldAria(kycInputId(field), errors[field])
  });
  const wrapper = (field: KycField) => ({
    id: kycInputId(field),
    label: t(field),
    error: errorText(field)
  });

  const textField = (
    name: KycTextField,
    input: React.ComponentProps<'input'>,
    field: Pick<React.ComponentProps<typeof ZFormField>, 'hint' | 'className'> = {}
  ) => (
    <form.AppField name={name}>
      {({ state, handleChange }) => (
        <ZFormField {...wrapper(name)} {...field}>
          <input
            {...control(name)}
            {...input}
            value={state.value}
            onChange={(e) => {
              handleChange(e.target.value);
              clearError(name);
            }}
          />
        </ZFormField>
      )}
    </form.AppField>
  );

  return (
    <form
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        e.stopPropagation();
        void form.handleSubmit();
      }}
      className='border-z-line-soft flex flex-col gap-5 border-t pt-6'
    >
      <div className='grid gap-5 min-[700px]:grid-cols-2'>
        {textField(
          'fullName',
          { autoComplete: 'name', maxLength: KYC_TEXT_MAX_LENGTH.fullName },
          { hint: t('fullNameHint'), className: 'min-[700px]:col-span-2' }
        )}
        {textField('birthDate', { type: 'date', max: latestBirthDate(), autoComplete: 'bday' })}
        <form.AppField name='country'>
          {(field) => (
            <ZFormField {...wrapper('country')}>
              <ZNativeSelect
                {...control('country')}
                value={field.state.value}
                onChange={(e) => field.handleChange(e.target.value)}
              >
                {countries.map(({ code, name }) => (
                  <option key={code} value={code}>
                    {name}
                  </option>
                ))}
              </ZNativeSelect>
            </ZFormField>
          )}
        </form.AppField>
        <form.AppField name='idType'>
          {(field) => (
            <ZFormField {...wrapper('idType')}>
              <ZNativeSelect
                {...control('idType')}
                value={field.state.value}
                onChange={(e) => {
                  field.handleChange(e.target.value as KycIdType);
                  clearError('idBack');
                }}
              >
                {KYC_ID_TYPES.map((type) => (
                  <option key={type} value={type}>
                    {t(`idTypes.${type}`)}
                  </option>
                ))}
              </ZNativeSelect>
            </ZFormField>
          )}
        </form.AppField>
        {textField('idNumber', {
          autoComplete: 'off',
          spellCheck: false,
          maxLength: KYC_TEXT_MAX_LENGTH.idNumber
        })}
      </div>

      <form.Subscribe selector={(state) => state.values.idType}>
        {(idType) => (
          <div className='grid gap-4 min-[700px]:grid-cols-3'>
            {PHOTO_FIELDS.filter((name) => name !== 'idBack' || needsBackPhoto(idType)).map(
              (name) => (
                <form.AppField key={name} name={name}>
                  {(field) => (
                    <KycPhotoInput
                      id={kycInputId(name)}
                      label={t(name)}
                      photo={field.state.value}
                      error={errorText(name)}
                      disabled={isPending}
                      onChange={(photo) => {
                        field.handleChange(photo);
                        clearError(name);
                      }}
                    />
                  )}
                </form.AppField>
              )
            )}
          </div>
        )}
      </form.Subscribe>

      <div className='flex flex-wrap items-center justify-between gap-3'>
        <span className='text-z-muted text-[12px]'>{t('photoHint')}</span>
        <ZButton
          type='submit'
          variant='primary'
          size='lg'
          className='px-6 max-[700px]:w-full'
          disabled={isPending}
          aria-busy={isPending}
        >
          {isPending ? t('sending') : t('submit')}
        </ZButton>
      </div>
    </form>
  );
}
