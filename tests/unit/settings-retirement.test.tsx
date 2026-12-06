import React from 'react';
import { describe, expect, it, mock } from 'bun:test';
import { renderToStaticMarkup } from 'react-dom/server';
import { navGroups } from '@/config/nav-config';
import { DEFAULT_AUTH_REDIRECT, ROUTES } from '@/config/routes';
import { echoTranslator } from '../helpers/element-tree';

mock.module('next-intl', () => ({ useTranslations: echoTranslator }));

const { SidebarUserMenu } = await import('@/components/layout/sidebar/sidebar-user-menu');
const { default: SettingsPage } = await import('@/app/dashboard/setting/page');

describe('Settings page retirement and mobile user menu', () => {
  it('removes the Settings link from navGroups', () => {
    const urls = navGroups.flatMap((group) => group.items.map((item) => item.url));
    expect(urls).not.toContain(ROUTES.DASHBOARD.SETTING);
  });

  it('redirects /dashboard/setting to the default auth route', () => {
    let thrown: unknown;
    try {
      SettingsPage();
    } catch (err) {
      thrown = err;
    }
    expect(thrown).toMatchObject({
      digest: expect.stringContaining(`NEXT_REDIRECT;replace;${DEFAULT_AUTH_REDIRECT}`)
    });
  });

  it('renders SidebarUserMenu for both mobile compact and desktop breakpoints', () => {
    const mobileHtml = renderToStaticMarkup(
      <SidebarUserMenu
        compact
        name='Nguyen Van A'
        email='a@zentrix.io'
        initials='NA'
        tier='F1'
        onSignOut={() => {}}
      />
    );
    const desktopHtml = renderToStaticMarkup(
      <SidebarUserMenu
        name='Nguyen Van A'
        email='a@zentrix.io'
        initials='NA'
        tier='F1'
        onSignOut={() => {}}
      />
    );

    expect(mobileHtml).toContain('min-[901px]:hidden');
    expect(mobileHtml).toContain('aria-label="Nguyen Van A"');
    expect(mobileHtml).toContain('F1');

    expect(desktopHtml).toContain('max-[900px]:hidden');
    expect(desktopHtml).toContain('a@zentrix.io');
  });
});
