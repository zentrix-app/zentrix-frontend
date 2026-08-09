import { NextResponse } from 'next/server';

export interface ApiResponseSuccess<T = unknown> {
  success: true;
  data: T;
}

export interface ApiResponseError {
  success: false;
  error: {
    message: string;
    status: number;
    code?: string;
  };
}

export type ApiResponse<T = unknown> = ApiResponseSuccess<T> | ApiResponseError;

/**
 * Wraps data into a standardized successful JSON response format: { success: true, ...data } or { success: true, data }
 */
export function successResponse<T>(
  data: T,
  status = 200,
  headers?: HeadersInit
): NextResponse<ApiResponseSuccess<T>> {
  return NextResponse.json(
    {
      success: true,
      data
    },
    {
      status,
      headers
    }
  );
}

/**
 * Wraps error details into a standardized error JSON response format: { success: false, error: { message, status, code } }
 */
export function errorResponse(
  message: string,
  status = 500,
  code?: string,
  headers?: HeadersInit
): NextResponse<ApiResponseError> {
  return NextResponse.json(
    {
      success: false,
      error: {
        message,
        status,
        code
      }
    },
    {
      status,
      headers
    }
  );
}
