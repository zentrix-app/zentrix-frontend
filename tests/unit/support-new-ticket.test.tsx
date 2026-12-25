import type * as React from 'react';
import { afterAll, expect, it, mock } from 'bun:test';
import { renderToStaticMarkup } from 'react-dom/server';
import { echoTranslator } from '../helpers/element-tree';

// Snapshot the originals: mock.module patches the live module bindings.
const realDialog = { ...(await import('@/components/ui/dialog')) };
const realNavigation = { ...(await import('next/navigation')) };
const realQueries = { ...(await import('@/features/support/queries')) };

let mutation = { isPending: false, isSuccess: false };
const Inline = ({ children }: { children?: React.ReactNode }) => <div>{children}</div>;

mock.module('next-intl', () => ({ useTranslations: echoTranslator, useLocale: () => 'en' }));
mock.module('next/navigation', () => ({ ...realNavigation, useRouter: () => ({ push() {} }) }));
// A portal renders nothing on the server
mock.module('@/components/ui/dialog', () => ({ ...realDialog, DialogContent: Inline }));
mock.module('@/features/support/queries', () => ({
  ...realQueries,
  useCreateTicket: () => ({ ...mutation, mutateAsync: async () => 's1' })
}));

const { NewTicketDialog } = await import('@/features/support/components/new-ticket-dialog');

afterAll(() => {
  mock.module('next/navigation', () => realNavigation);
  mock.module('@/components/ui/dialog', () => realDialog);
  mock.module('@/features/support/queries', () => realQueries);
});

const submitTag = () =>
  renderToStaticMarkup(<NewTicketDialog open onOpenChange={() => {}} prefill={null} />).match(
    /<button[^>]*type="submit"[^>]*>/
  )?.[0];

it('cannot send the same ticket again while the page of the new one opens', () => {
  expect(submitTag()).not.toContain('disabled=""');
  mutation = { isPending: false, isSuccess: true };
  expect(submitTag()).toContain('disabled=""');
});
