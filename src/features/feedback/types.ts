export enum FeedbackKind {
  BUG = 'bug',
  IDEA = 'idea'
}

export interface FeedbackPayload {
  kind: FeedbackKind;
  message: string;
  // Pathname only: query strings may carry private values
  pagePath: string;
  viewport: string;
}

export interface FeedbackResult {
  issueNumber: number;
}
