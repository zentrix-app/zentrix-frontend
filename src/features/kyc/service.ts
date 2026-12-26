import { BaseService, type RequestOptions } from '@/lib/services/base.service';
import { parseResponse } from '@/lib/services/parse';
import { kycStateWireSchema } from './schema';
import type { KycFormValues, KycState } from './types';
import { needsBackPhoto } from './validate';

function toKycFormData(values: KycFormValues): FormData {
  const data = new FormData();
  data.set('full_name', values.fullName.trim());
  data.set('birth_date', values.birthDate);
  data.set('country', values.country);
  data.set('id_type', values.idType);
  data.set('id_number', values.idNumber.trim());
  if (values.idFront) data.set('id_front', values.idFront);
  if (values.idBack && needsBackPhoto(values.idType)) data.set('id_back', values.idBack);
  if (values.selfie) data.set('selfie', values.selfie);
  return data;
}

export class KycService extends BaseService {
  constructor() {
    super('/api/kyc');
  }

  /** GET /api/v1/kyc */
  async getState(options?: RequestOptions): Promise<KycState> {
    const raw = await this.get<unknown>('', options);
    const wire = parseResponse(kycStateWireSchema, raw, 'GET /kyc');
    return {
      status: wire.status,
      required: wire.required,
      submittedAt: wire.submitted_at || null,
      rejectReason: wire.reject_reason ?? ''
    };
  }

  /** POST /api/v1/kyc (multipart) */
  async submit(values: KycFormValues): Promise<void> {
    await this.post<unknown>('', toKycFormData(values));
  }
}

export const kycService = new KycService();
