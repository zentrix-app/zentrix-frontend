import { FEEDBACK_LABEL_MAX_LENGTH } from './constants';
import type { CopyLabel } from './types';

export type CopyMatcher = (raw: string | null | undefined) => CopyLabel | undefined;

const MAX_KEYS = 8;
const MORE_KEYS_MARK = '…';
const MAX_CANDIDATE_LENGTH = 200;
// A template with less fixed text than this would match almost anything
const MIN_TEMPLATE_LETTERS = 3;
export const PLACEHOLDER_REGEX = /\{\w+\}/g;
const REGEX_SPECIAL_CHARS = /[.*+?^${}()|[\]\\]/g;

const normalize = (text: string) => text.replace(/\s+/g, ' ').trim();

function collectMessages(node: unknown, path: string, out: Map<string, string[]>): void {
  if (typeof node === 'string') {
    const text = normalize(node);
    const keys = out.get(text);
    if (keys) keys.push(path);
    else out.set(text, [path]);
    return;
  }
  if (!node || typeof node !== 'object') return;
  for (const [key, value] of Object.entries(node)) {
    collectMessages(value, path ? `${path}.${key}` : key, out);
  }
}

/** Regex for "Details of {name}"; null for plurals, rich text and templates that are too generic. */
function templateRegex(text: string): RegExp | null {
  const fixedParts = text.split(PLACEHOLDER_REGEX);
  const fixedText = fixedParts.join('');
  const letters = fixedText.match(/\p{L}/gu)?.length ?? 0;
  if (/[{}<]/.test(fixedText) || letters < MIN_TEMPLATE_LETTERS) return null;
  const pattern = fixedParts.map((part) => part.replace(REGEX_SPECIAL_CHARS, '\\$&')).join('.+?');
  return new RegExp(`^${pattern}$`);
}

/**
 * Recognizes on-screen text as one of the app's own messages. Only the message itself is returned
 * ("Details of {name}"), so names, balances and addresses on the page cannot reach an issue.
 */
export function createCopyMatcher(messages: unknown): CopyMatcher {
  const byText = new Map<string, string[]>();
  collectMessages(messages, '', byText);

  const templates: { regex: RegExp; text: string }[] = [];
  for (const text of byText.keys()) {
    const regex = text.includes('{') ? templateRegex(text) : null;
    if (regex) templates.push({ regex, text });
  }

  return (raw) => {
    const candidate = normalize(raw ?? '');
    if (!candidate || candidate.length > MAX_CANDIDATE_LENGTH) return undefined;
    const text = byText.has(candidate)
      ? candidate
      : templates.find(({ regex }) => regex.test(candidate))?.text;
    if (!text) return undefined;
    const keys = byText.get(text)!;
    const shownKeys = keys.length > MAX_KEYS ? [...keys.slice(0, MAX_KEYS), MORE_KEYS_MARK] : keys;
    const key = shownKeys.join(', ');
    return {
      text: text.slice(0, FEEDBACK_LABEL_MAX_LENGTH),
      key: key.slice(0, FEEDBACK_LABEL_MAX_LENGTH)
    };
  };
}
