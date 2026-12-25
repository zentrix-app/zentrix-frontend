import type { ZentrixTokenClaims } from '@/lib/auth/jwt';
import { subjectFromClaims, tierFromClaims } from '@/lib/auth/jwt';
import { FeedbackKind, type FeedbackPayload } from '@/features/feedback/types';

const TITLE_MAX_LENGTH = 80;
const USER_AGENT_MAX_LENGTH = 300;
const UNKNOWN_VALUE = 'unknown';
const FEEDBACK_LABEL = 'feedback';
const ZERO_WIDTH_SPACE = '\u200b';

const KIND_META: Record<FeedbackKind, { title: string; label: string }> = {
  [FeedbackKind.BUG]: { title: 'Bug', label: 'bug' },
  [FeedbackKind.IDEA]: { title: 'Idea', label: 'enhancement' }
};

export interface IssueContent {
  title: string;
  body: string;
  labels: string[];
}

// Stops user text from pinging people, linking other issues or injecting HTML
function neutralizeMarkdown(text: string): string {
  return text.replace(/</g, '&lt;').replace(/[@#]/g, `$&${ZERO_WIDTH_SPACE}`);
}

function inlineCode(value: string | undefined | null): string {
  return `\`${(value || UNKNOWN_VALUE).replace(/[`\r\n]/g, ' ')}\``;
}

function buildTitle(kind: FeedbackKind, message: string): string {
  const firstLine = Array.from(message.split('\n', 1)[0]!.trim());
  const summary =
    firstLine.length > TITLE_MAX_LENGTH
      ? `${firstLine.slice(0, TITLE_MAX_LENGTH).join('')}…`
      : firstLine.join('');
  return `[${KIND_META[kind].title}] ${summary}`;
}

export function buildIssueContent(
  { kind, message, pagePath, viewport }: FeedbackPayload,
  claims: ZentrixTokenClaims,
  userAgent: string | null
): IssueContent {
  const metadata = [
    ['Page', pagePath],
    ['Viewport', viewport],
    ['User ID', subjectFromClaims(claims)],
    ['Role', tierFromClaims(claims)],
    ['Tenant', claims.tenant_id],
    ['Browser', userAgent?.slice(0, USER_AGENT_MAX_LENGTH)]
  ] as const;

  const details = metadata.map(([label, value]) => `- **${label}:** ${inlineCode(value)}`);
  // Not inline code, so GitHub links the full SHA to its commit
  details.push(`- **Commit:** ${process.env.APP_COMMIT_SHA || UNKNOWN_VALUE}`);

  return {
    title: buildTitle(kind, message),
    body: [neutralizeMarkdown(message), '---', details.join('\n')].join('\n\n'),
    labels: [FEEDBACK_LABEL, KIND_META[kind].label]
  };
}
