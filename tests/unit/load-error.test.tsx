import React from 'react';
import { describe, expect, it, mock } from 'bun:test';
import { renderToStaticMarkup } from 'react-dom/server';
import en from '@/locales/en/common.json';
import vi from '@/locales/vi/common.json';
import { ApiError } from '@/lib/services/api-error';
import { actionErrorKey, loadErrorReason, LoadErrorReason } from '@/lib/services/load-error';
import { echoTranslator } from '../helpers/element-tree';
import { withAuth } from '../helpers/with-auth';

mock.module('next-intl', () => ({ useTranslations: echoTranslator }));

const { default: DashboardError } = await import('@/app/dashboard/error');
const { SessionBlocked } = await import('@/components/layout/session-blocked');
const { SessionAccess, accessFromStatus } = await import('@/lib/auth/session-access');
const { UnavailableButton } = await import('@/components/zentrix/unavailable-button');

const RAW = 'dial tcp 10.0.0.3:5432: connect refused';
const render = (error: Error) =>
  renderToStaticMarkup(withAuth(<DashboardError error={error} reset={() => {}} />));

describe('load error reasons', () => {
  it.each([
    [401, LoadErrorReason.SESSION_ENDED],
    [403, LoadErrorReason.REFUSED],
    [404, LoadErrorReason.GENERIC],
    [429, LoadErrorReason.RATE_LIMITED],
    [500, LoadErrorReason.UNAVAILABLE]
  ])('maps %d, also when only the digest is left', (statusCode, reason) => {
    const error = new ApiError({ message: RAW, statusCode });
    expect(loadErrorReason(error)).toBe(reason);
    const inBrowser = Object.assign(new Error('hidden'), { digest: `${error.digest}@E1` });
    expect(loadErrorReason(inBrowser)).toBe(reason);
  });

  it('treats anything else as generic', () => {
    for (const error of [new Error(RAW), null, 'x', { digest: 'API_ERROR_' }, { digest: '123' }]) {
      expect(loadErrorReason(error)).toBe(LoadErrorReason.GENERIC);
    }
  });

  it('never says that loading failed when a save or send failed', () => {
    expect(actionErrorKey(new TypeError('Failed to fetch'))).toBe('actionFailed');
    expect(actionErrorKey(new ApiError({ message: RAW, statusCode: 404 }))).toBe('actionFailed');
    expect(actionErrorKey(new ApiError({ message: RAW, statusCode: 429 }))).toBe(
      'loadErrors.rateLimited'
    );
    expect(vi.common.actionFailed).toBeTruthy();
    expect(en.common.actionFailed).toBeTruthy();
  });

  it('has a text for every reason in both languages', () => {
    const reasons = Object.values(LoadErrorReason).toSorted();
    expect(Object.keys(vi.common.loadErrors).toSorted()).toEqual(reasons);
    expect(Object.keys(en.common.loadErrors).toSorted()).toEqual(reasons);
  });

  it('never shows the raw message on the error page', () => {
    const html = render(new ApiError({ message: RAW, statusCode: 500 }));
    expect(html).not.toContain(RAW);
    expect(html).toContain('common.loadErrors.unavailable');
    expect(html).toContain('common.retry');
  });

  it('offers a new sign-in when the session ended', () => {
    const html = render(new ApiError({ message: RAW, statusCode: 401 }));
    expect(html).toContain('common.session.ended.action');
    expect(html).not.toContain('common.retry');
  });
});

describe('blocked session', () => {
  it('blocks only on a refusal', () => {
    expect(accessFromStatus(401)).toBe(SessionAccess.ENDED);
    expect(accessFromStatus(403)).toBe(SessionAccess.LOCKED);
    expect(accessFromStatus(200)).toBe(SessionAccess.ACTIVE);
    expect(accessFromStatus(503)).toBe(SessionAccess.ACTIVE);
  });

  it('says what happened and offers a button, not a link that would loop', () => {
    const html = renderToStaticMarkup(withAuth(<SessionBlocked access={SessionAccess.LOCKED} />));
    expect(html).toContain('common.session.locked.title');
    expect(html).toContain('common.session.locked.action');
    expect(html).not.toContain('href=');
  });
});

describe('UnavailableButton', () => {
  it('is disabled and says so', () => {
    const html = renderToStaticMarkup(<UnavailableButton>Export</UnavailableButton>);
    expect(html).toContain('disabled');
    expect(html).toContain('common.notAvailableYet');
  });
});
