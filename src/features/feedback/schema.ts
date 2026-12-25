import { z } from 'zod';
import { FEEDBACK_MESSAGE_MAX_LENGTH, FEEDBACK_PAGE_PATH_MAX_LENGTH } from './constants';
import { FeedbackKind } from './types';

const VIEWPORT_REGEX = /^\d{1,5}x\d{1,5}$/;

export const feedbackPayloadSchema = z.object({
  kind: z.enum(FeedbackKind),
  message: z.string().trim().min(1).max(FEEDBACK_MESSAGE_MAX_LENGTH),
  pagePath: z.string().startsWith('/').max(FEEDBACK_PAGE_PATH_MAX_LENGTH),
  viewport: z.string().regex(VIEWPORT_REGEX)
});

export const feedbackResultSchema = z.object({ issueNumber: z.number().int().positive() });
