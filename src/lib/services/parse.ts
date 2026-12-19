import type { z } from 'zod';
import { ApiError, type FieldError } from './base.service';

const SCHEMA_MISMATCH_STATUS = 502;
const ROOT_PATH_LABEL = '(root)';

export class ResponseSchemaError extends ApiError {
  constructor(context: string, errors: FieldError[]) {
    super({
      message: `Unexpected response shape from ${context}`,
      statusCode: SCHEMA_MISMATCH_STATUS,
      errors
    });
    this.name = 'ResponseSchemaError';
  }
}

function toFieldErrors(error: z.ZodError): FieldError[] {
  return error.issues.map((issue) => ({
    field: issue.path.join('.') || ROOT_PATH_LABEL,
    message: issue.message
  }));
}

/** Validates a backend payload against a schema; throws a typed error instead of leaking `any`. */
export function parseResponse<S extends z.ZodType>(
  schema: S,
  data: unknown,
  context: string
): z.output<S> {
  const result = schema.safeParse(data);
  if (!result.success) throw new ResponseSchemaError(context, toFieldErrors(result.error));
  return result.data;
}

/** Like parseResponse, but a malformed or missing payload yields the fallback. */
export function parseResponseOr<S extends z.ZodType>(
  schema: S,
  data: unknown,
  fallback: z.output<S>
): z.output<S> {
  const result = schema.safeParse(data);
  return result.success ? result.data : fallback;
}
