import { FeedbackKind, type FeedbackDraft } from './types';

export const FEEDBACK_API_PATH = '/api/feedback';
export const FEEDBACK_MESSAGE_MAX_LENGTH = 2000;
export const FEEDBACK_PAGE_PATH_MAX_LENGTH = 512;
export const EMPTY_FEEDBACK_DRAFT: FeedbackDraft = { kind: FeedbackKind.BUG, message: '' };
export const FEEDBACK_SELECTOR_MAX_LENGTH = 1000;
export const FEEDBACK_LABEL_MAX_LENGTH = 400;
