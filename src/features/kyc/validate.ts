import {
  KYC_ID_NUMBER,
  KYC_MAX_PHOTO_BYTES,
  KYC_MIN_AGE_YEARS,
  KYC_PHOTO_TYPES
} from './constants';
import {
  KycFieldError,
  KycIdType,
  type KycField,
  type KycFormErrors,
  type KycFormValues
} from './types';

const pad = (value: number) => String(value).padStart(2, '0');

/** Latest birth date (yyyy-mm-dd) of somebody who is old enough today. */
export function latestBirthDate(now: Date = new Date()): string {
  return `${now.getFullYear() - KYC_MIN_AGE_YEARS}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

export const needsBackPhoto = (idType: KycIdType): boolean => idType !== KycIdType.PASSPORT;

function photoError(photo: File | null): KycFieldError | null {
  if (!photo) return KycFieldError.REQUIRED;
  if (!KYC_PHOTO_TYPES.includes(photo.type)) return KycFieldError.FILE_TYPE;
  return photo.size > KYC_MAX_PHOTO_BYTES ? KycFieldError.FILE_SIZE : null;
}

function idNumberError(value: string): KycFieldError | null {
  if (!value.trim()) return KycFieldError.REQUIRED;
  return KYC_ID_NUMBER.test(value.trim()) ? null : KycFieldError.INVALID;
}

const textError = (value: string) => (value.trim() ? null : KycFieldError.REQUIRED);

function birthDateError(value: string, now: Date): KycFieldError | null {
  if (!value) return KycFieldError.REQUIRED;
  return value > latestBirthDate(now) ? KycFieldError.UNDERAGE : null;
}

export function validateKycForm(values: KycFormValues, now: Date = new Date()): KycFormErrors {
  const checks: Array<[KycField, KycFieldError | null]> = [
    ['fullName', textError(values.fullName)],
    ['birthDate', birthDateError(values.birthDate, now)],
    ['country', textError(values.country)],
    ['idNumber', idNumberError(values.idNumber)],
    ['idFront', photoError(values.idFront)],
    ['idBack', needsBackPhoto(values.idType) ? photoError(values.idBack) : null],
    ['selfie', photoError(values.selfie)]
  ];
  return Object.fromEntries(checks.filter(([, error]) => error !== null));
}
