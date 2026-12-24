import { describe, expect, it } from 'bun:test';
import { checkSource } from '../../scripts/i18n-usage';

const MESSAGES = {
  pagination: { next: 'Next' },
  auth: { login: { failed: 'Failed', title: 'Title' }, register: { title: 'Title' } },
  trade: { status: { settled: 'Settled' } }
};
const issuesOf = (code: string) => checkSource('x.tsx', code, MESSAGES).issues;

describe('i18n usage check', () => {
  it('accepts keys that exist', () => {
    expect(
      issuesOf(`function A({ s }) {
        const t = useTranslations('pagination');
        const all = useTranslations();
        t('next'); t.rich('next', {}); all('auth.login.title');
      }
      async function B({ s }) {
        const t = await getTranslations({ locale, namespace: 'trade' });
        t(\`status.\${s}\`);
      }`)
    ).toEqual([]);
  });

  it('reports a missing namespace', () => {
    expect(issuesOf(`function A() { const t = useTranslations('common.pagination'); }`)).toEqual([
      `x.tsx:1 namespace "'common.pagination'"`
    ]);
  });

  it('reports a missing key, per component and per method', () => {
    const issues = issuesOf(`function A() { const t = useTranslations('auth.login'); t('failed'); }
function B() { const t = useTranslations('auth.register'); t('failed'); t.rich('gone'); }`);
    expect(issues).toEqual([
      `x.tsx:2 key 'failed' in "auth.register"`,
      `x.tsx:2 key 'gone' in "auth.register"`
    ]);
  });

  it('checks both sides of a condition and the fixed part of a computed key', () => {
    const code = (body: string) =>
      issuesOf(`function A({ c }) { const t = useTranslations('trade'); ${body} }`);
    expect(code(`t(c ? 'status.settled' : 'status.gone');`)).toHaveLength(1);
    expect(code('t(`state.${c}`);')).toHaveLength(1);
  });

  it('reads namespaces from constants and checks translators passed as a parameter', () => {
    expect(
      issuesOf(`const NS = 'auth.login';
        function A() { const t = useTranslations(NS); return row(t); }
        const row = (t) => t('title') + t('gone');`)
    ).toEqual([`x.tsx:3 key 'gone' in "auth.login"`]);
  });

  it('counts keys it cannot resolve instead of guessing', () => {
    const result = checkSource(
      'x.tsx',
      `function A({ key }) { const t = useTranslations('trade'); t(key); }`,
      MESSAGES
    );
    expect(result).toEqual({ issues: [], checkedCalls: 0, skippedCalls: 1 });
  });
});
