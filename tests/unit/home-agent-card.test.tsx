import ReactDOMServer from 'react-dom/server';
import { describe, expect, it, mock } from 'bun:test';

mock.module('next-intl', () => ({
  useTranslations: () => (key: string) => `t:${key}`
}));

const { AgentCard } = await import('@/features/home/components/agent-card');

describe('AgentCard link status', () => {
  it('shows the linked badge and lock note only when the link is confirmed', () => {
    const html = ReactDOMServer.renderToString(<AgentCard code='F1CODE' linked />);
    expect(html).toContain('t:linked');
    expect(html).toContain('t:locked');
    expect(html).not.toContain('t:unknown');
  });

  it('renders a neutral card while the status is unknown', () => {
    const html = ReactDOMServer.renderToString(<AgentCard linked={false} />);
    expect(html).not.toContain('t:linked');
    expect(html).not.toContain('t:locked');
    expect(html).toContain('t:unknown');
  });
});
