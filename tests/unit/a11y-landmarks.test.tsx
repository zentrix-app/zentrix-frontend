import React from 'react';
import { describe, expect, it, mock } from 'bun:test';
import { renderToStaticMarkup } from 'react-dom/server';
import { MAIN_CONTENT_ID } from '@/config/constants';
import { echoTranslator } from '../helpers/element-tree';

mock.module('next-intl', () => ({ useTranslations: echoTranslator, useLocale: () => 'en' }));

const { default: PageContainer } = await import('@/components/layout/page-container');

function countOccurrences(html: string, needle: string): number {
  return html.split(needle).length - 1;
}

describe('PageContainer main landmark', () => {
  it('renders a single focusable main that the skip link can target', () => {
    const html = renderToStaticMarkup(
      <PageContainer pageTitle='Title'>
        <p>content</p>
      </PageContainer>
    );

    expect(countOccurrences(html, '<main')).toBe(1);
    expect(html).toContain(`id="${MAIN_CONTENT_ID}"`);
    expect(html).toContain('tabindex="-1"');
  });

  it('keeps the skip-link target when access is denied', () => {
    const html = renderToStaticMarkup(
      <PageContainer access={false}>
        <p>secret</p>
      </PageContainer>
    );

    expect(html).toContain(`id="${MAIN_CONTENT_ID}"`);
    expect(html).toContain('noAccess');
    expect(html).not.toContain('secret');
  });
});
