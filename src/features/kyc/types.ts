export enum KycStatus {
  NONE = 'NONE',
  PENDING = 'PENDING',
  APPROVED = 'APPROVED',
  REJECTED = 'REJECTED'
}

export interface KycState {
  status: KycStatus;
  // True while withdrawals need an approved identity check
  required: boolean;
  submittedAt: string | null;
  rejectReason: string;
}

export enum KycIdType {
  NATIONAL_ID = 'NATIONAL_ID',
  PASSPORT = 'PASSPORT',
  DRIVER_LICENSE = 'DRIVER_LICENSE'
}

export interface KycFormValues {
  fullName: string;
  // yyyy-mm-dd
  birthDate: string;
  // ISO 3166-1 alpha-2
  country: string;
  idType: KycIdType;
  idNumber: string;
  idFront: File | null;
  idBack: File | null;
  selfie: File | null;
}

export type KycField = keyof KycFormValues;
export type KycPhotoField = 'idFront' | 'idBack' | 'selfie';

export enum KycFieldError {
  REQUIRED = 'required',
  INVALID = 'invalid',
  UNDERAGE = 'underage',
  FILE_TYPE = 'fileType',
  FILE_SIZE = 'fileSize'
}

export type KycFormErrors = Partial<Record<KycField, KycFieldError>>;
