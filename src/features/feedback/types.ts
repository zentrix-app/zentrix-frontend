export enum FeedbackKind {
  BUG = 'bug',
  IDEA = 'idea'
}

export type FeedbackDraft = {
  kind: FeedbackKind;
  message: string;
};

export interface FeedbackPayload extends FeedbackDraft {
  // Pathname only: query strings may carry private values
  pagePath: string;
  viewport: string;
}

export interface FeedbackResult {
  issueNumber: number;
}
