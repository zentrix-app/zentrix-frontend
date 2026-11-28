import { describe, expect, it } from 'bun:test';
import { ApiError, BaseService, type PaginatedResult } from '@/lib/services/base.service';

describe('BaseService & ApiError Standardized Response Handling', () => {
  it('ApiError preserves and parses field validation errors', () => {
    const err = new ApiError({
      message: 'Validation failed',
      statusCode: 422,
      errors: [
        { field: 'amount', message: 'minimum 10 USDT required' },
        { field: 'wallet_address', message: 'invalid BEP-20 address' }
      ]
    });

    expect(err.statusCode).toBe(422);
    expect(err.message).toBe('Validation failed');
    expect(err.errors?.length).toBe(2);
    expect(err.getFieldError('amount')).toBe('minimum 10 USDT required');
    expect(err.getFieldError('wallet_address')).toBe('invalid BEP-20 address');
    expect(err.getFieldError('non_existent')).toBeUndefined();
  });

  it('ApiError extracts nested errors from error object', () => {
    const err = new ApiError({
      message: 'Validation failed',
      statusCode: 400,
      error: {
        message: 'Bad Request',
        status: 400,
        errors: [{ field: 'email', message: 'invalid email' }]
      }
    });

    expect(err.errors?.length).toBe(1);
    expect(err.getFieldError('email')).toBe('invalid email');
  });

  it('handles successful unpaginated response cleanly', async () => {
    class TestService extends BaseService {
      public testHandleResponse<T>(res: Response) {
        return this.handleResponse<T>(res);
      }
    }

    const service = new TestService('/api/test');
    const mockRes = new Response(
      JSON.stringify({
        success: true,
        status_code: 200,
        message: 'ok',
        data: { id: 'item_1', name: 'Zentrix' }
      }),
      { status: 200, headers: { 'Content-Type': 'application/json' } }
    );

    const result = await service.testHandleResponse<{ id: string; name: string }>(mockRes);
    expect(result.id).toBe('item_1');
    expect(result.name).toBe('Zentrix');
  });

  it('handles paginated response via getPaginated', async () => {
    class TestService extends BaseService {
      public testHandleResponse<T>(res: Response, isPaginated = true) {
        return this.handleResponse<T>(res, isPaginated);
      }
    }

    const service = new TestService('/api/test');
    const mockRes = new Response(
      JSON.stringify({
        success: true,
        status_code: 200,
        message: 'items retrieved',
        data: [{ id: '1' }, { id: '2' }],
        pagination: {
          page: 1,
          page_size: 20,
          total_items: 45,
          total_pages: 3
        }
      }),
      { status: 200, headers: { 'Content-Type': 'application/json' } }
    );

    const result = await service.testHandleResponse<PaginatedResult<{ id: string }>>(mockRes, true);

    expect(result.data.length).toBe(2);
    expect(result.pagination.page).toBe(1);
    expect(result.pagination.total_pages).toBe(3);
    expect(result.pagination.total_items).toBe(45);
  });

  it('throws ApiError with field details when response has success: false', async () => {
    class TestService extends BaseService {
      public testHandleResponse<T>(res: Response) {
        return this.handleResponse<T>(res);
      }
    }

    const service = new TestService('/api/test');
    const mockRes = new Response(
      JSON.stringify({
        success: false,
        status_code: 422,
        message: 'Invalid withdrawal parameters',
        errors: [{ field: 'amount', message: 'insufficient balance' }]
      }),
      { status: 422, headers: { 'Content-Type': 'application/json' } }
    );

    try {
      await service.testHandleResponse(mockRes);
      expect(true).toBe(false); // should not reach
    } catch (e: any) {
      expect(e).toBeInstanceOf(ApiError);
      expect(e.statusCode).toBe(422);
      expect(e.getFieldError('amount')).toBe('insufficient balance');
    }
  });
});
