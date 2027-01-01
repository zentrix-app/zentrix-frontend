const ENABLED_VALUE = 'true';

// Runtime Worker var, set per environment in wrangler.jsonc. Not NEXT_PUBLIC_*: those get inlined at build time.
export function isFeedbackEnabled(): boolean {
  return process.env.FEEDBACK_ENABLED === ENABLED_VALUE;
}
