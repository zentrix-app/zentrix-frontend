export interface FieldError {
  field: string;
  message: string;
}

export interface ApiErrorResponse {
  message: string;
  statusCode: number;
  code?: string;
  error?: string | { message?: string; code?: string; status?: number; errors?: FieldError[] };
  errors?: FieldError[];
}

export const API_ERROR_DIGEST_PREFIX = 'API_ERROR_';

export class ApiError extends Error {
  statusCode: number;
  // The only part of a server component error that production sends to the browser
  digest: string;
  // Stable machine-readable reason; only some refusals have one
  code?: string;
  error?: string;
  errors?: FieldError[];

  constructor(response: ApiErrorResponse) {
    const errorMsg = typeof response.error === 'object' ? response.error?.message : response.error;
    super(response.message || errorMsg || 'An unknown error occurred');
    this.statusCode = response.statusCode;
    this.digest = `${API_ERROR_DIGEST_PREFIX}${response.statusCode}`;
    this.error = errorMsg;
    this.code =
      response.code || (typeof response.error === 'object' ? response.error?.code : undefined);
    this.errors =
      response.errors || (typeof response.error === 'object' ? response.error?.errors : undefined);
    this.name = 'ApiError';
  }

  getFieldError(field: string): string | undefined {
    return this.errors?.find((e) => e.field === field)?.message;
  }
}
