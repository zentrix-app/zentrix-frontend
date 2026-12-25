const ENABLED_VALUE = 'true';

// Runtime Worker var, set only for staging. Not NEXT_PUBLIC_*: those get inlined at build time.
export function isFeedbackEnabled(): boolean {
  return process.env.FEEDBACK_ENABLED === ENABLED_VALUE;
}
