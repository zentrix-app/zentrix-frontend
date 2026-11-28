import { describe, expect, it } from 'bun:test';
import { z } from 'zod';
import { parseResponse, parseResponseOr, ResponseSchemaError } from '@/lib/services/parse';
import { ApiError } from '@/lib/services/base.service';

const schema = z.object({ id: z.string(), amount: z.number() });

describe('parseResponse', () => {
  it('returns typed data when the payload matches', () => {
    const result = parseResponse(schema, { id: 'a', amount: 3 }, 'test');
    expect(result).toEqual({ id: 'a', amount: 3 });
  });

  it('throws a ResponseSchemaError carrying field paths on mismatch', () => {
    let caught: unknown;
    try {
      parseResponse(schema, { id: 1 }, 'GET /x');
    } catch (e) {
      caught = e;
    }
    expect(caught).toBeInstanceOf(ResponseSchemaError);
    expect(caught).toBeInstanceOf(ApiError);
    const err = caught as ResponseSchemaError;
    expect(err.statusCode).toBe(502);
    expect(err.message).toContain('GET /x');
    expect(err.errors?.map((e) => e.field).toSorted()).toEqual(['amount', 'id']);
  });

  it('labels root-level mismatches', () => {
    expect(() => parseResponse(schema, null, 'ctx')).toThrow(ResponseSchemaError);
  });
});

describe('parseResponseOr', () => {
  it('returns the fallback on mismatch', () => {
    expect(parseResponseOr(schema, 'nope', { id: 'f', amount: 0 })).toEqual({ id: 'f', amount: 0 });
  });
  it('returns parsed data on match', () => {
    expect(parseResponseOr(schema, { id: 'a', amount: 1 }, { id: 'f', amount: 0 })).toEqual({
      id: 'a',
      amount: 1
    });
  });
});
