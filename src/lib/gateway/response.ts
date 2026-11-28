import { NextResponse } from 'next/server';

export interface FieldError {
  field: string;
  message: string;
}

export interface ApiResponseSuccess<T = unknown> {
  success: true;
  data: T;
  pagination?: unknown;
}

export interface ApiResponseError {
  success: false;
  error: {
    message: string;
    status: number;
    code?: string;
    errors?: FieldError[];
  };
}

export type ApiResponse<T = unknown> = ApiResponseSuccess<T> | ApiResponseError;

/**
 * Wraps data into a standardized successful JSON response format: { success: true, ...data } or { success: true, data }
 */
export function successResponse<T>(
  data: T,
  status = 200,
  headers?: HeadersInit,
  pagination?: unknown
): NextResponse<ApiResponseSuccess<T>> {
  return NextResponse.json(
    {
      success: true,
      data,
      ...(pagination !== undefined ? { pagination } : {})
    },
    {
      status,
      headers
    }
  );
}

/**
 * Wraps error details into a standardized error JSON response format: { success: false, error: { message, status, code, errors } }
 */
export function errorResponse(
  message: string,
  status = 500,
  code?: string,
  errors?: FieldError[],
  headers?: HeadersInit
): NextResponse<ApiResponseError> {
  return NextResponse.json(
    {
      success: false,
      error: {
        message,
        status,
        code,
        ...(errors && errors.length > 0 ? { errors } : {})
      }
    },
    {
      status,
      headers
    }
  );
}
