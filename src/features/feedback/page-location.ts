import { FEEDBACK_PAGE_PATH_MAX_LENGTH } from './constants';
import type { PageLocation } from './types';

// Search text, member ids and account numbers stay out of the issue
const REPORTED_QUERY_KEYS = ['page', 'type', 'period', 'range', 'size'] as const;
const REPORTED_VALUE_REGEX = /^[\w-]{1,20}$/;

export function toReportedPath(pathname: string, search: string): string {
  const params = new URLSearchParams(search);
  const reported = new URLSearchParams();
  for (const key of REPORTED_QUERY_KEYS) {
    const value = params.get(key);
    if (value && REPORTED_VALUE_REGEX.test(value)) reported.set(key, value);
  }
  const query = reported.toString();
  return (query ? `${pathname}?${query}` : pathname).slice(0, FEEDBACK_PAGE_PATH_MAX_LENGTH);
}

// Some pages have no heading, so the active menu item names them; its first span excludes the badge
const PAGE_TITLE_SELECTORS = ['h1', 'nav a[aria-current="page"] span'] as const;

function readPageTitle(): string | undefined {
  for (const selector of PAGE_TITLE_SELECTORS) {
    const title = document.querySelector(selector)?.textContent?.trim();
    if (title) return title;
  }
  return undefined;
}

export function readPageLocation(): PageLocation {
  const { pathname, search } = window.location;
  return {
    path: toReportedPath(pathname, search),
    title: readPageTitle() ?? pathname
  };
}
