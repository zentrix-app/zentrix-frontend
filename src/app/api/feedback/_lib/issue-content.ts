import type { ZentrixTokenClaims } from '@/lib/auth/jwt';
import { subjectFromClaims, tierFromClaims } from '@/lib/auth/jwt';
import { FeedbackKind, type CopyLabel, type FeedbackPayload } from '@/features/feedback/types';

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

// The message key leads straight to the component that renders the text
const copyCode = ({ text, key }: CopyLabel): string => `${inlineCode(text)} (${inlineCode(key)})`;

function describeLocation({ pagePath, element }: FeedbackPayload): string[] {
  const rows: (readonly [string, string | undefined])[] = [
    ['Page', inlineCode(pagePath)],
    ['Section', element?.section && copyCode(element.section)],
    [
      'Element',
      element && [element.type, element.label && copyCode(element.label)].filter(Boolean).join(' ')
    ],
    ['Column', element?.column && copyCode(element.column)],
    ['Selector', element && inlineCode(element.selector)],
    ['Position', element && inlineCode(element.position)]
  ];
  return rows.filter(([, value]) => value).map(([label, value]) => `- **${label}:** ${value}`);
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
  payload: FeedbackPayload,
  claims: ZentrixTokenClaims,
  userAgent: string | null
): IssueContent {
  const { kind, message, viewport } = payload;
  const metadata = [
    ['Viewport', viewport],
    ['User ID', subjectFromClaims(claims)],
    ['Role', tierFromClaims(claims)],
    ['Tenant', claims.tenant_id],
    ['Browser', userAgent?.slice(0, USER_AGENT_MAX_LENGTH)]
  ] as const;

  const details = [
    ...describeLocation(payload),
    ...metadata.map(([label, value]) => `- **${label}:** ${inlineCode(value)}`)
  ];
  // Not inline code, so GitHub links the full SHA to its commit
  details.push(`- **Commit:** ${process.env.APP_COMMIT_SHA || UNKNOWN_VALUE}`);

  return {
    title: buildTitle(kind, message),
    body: [neutralizeMarkdown(message), '---', details.join('\n')].join('\n\n'),
    labels: [FEEDBACK_LABEL, KIND_META[kind].label]
  };
}
