import { z } from 'zod';
import {
  FEEDBACK_LABEL_MAX_LENGTH,
  FEEDBACK_MESSAGE_MAX_LENGTH,
  FEEDBACK_PAGE_PATH_MAX_LENGTH,
  FEEDBACK_SELECTOR_MAX_LENGTH
} from './constants';
import { FeedbackKind, PickedElementType } from './types';

const VIEWPORT_REGEX = /^\d{1,5}x\d{1,5}$/;
const POSITION_REGEX = /^-?\d{1,6},-?\d{1,6} \d{1,6}x\d{1,6}$/;

const copyLabelSchema = z.object({
  text: z.string().min(1).max(FEEDBACK_LABEL_MAX_LENGTH),
  key: z.string().min(1).max(FEEDBACK_LABEL_MAX_LENGTH)
});

const pickedElementSchema = z.object({
  type: z.enum(PickedElementType),
  selector: z.string().min(1).max(FEEDBACK_SELECTOR_MAX_LENGTH),
  position: z.string().regex(POSITION_REGEX),
  label: copyLabelSchema.optional(),
  section: copyLabelSchema.optional(),
  column: copyLabelSchema.optional()
});

export const feedbackPayloadSchema = z.object({
  kind: z.enum(FeedbackKind),
  message: z.string().trim().min(1).max(FEEDBACK_MESSAGE_MAX_LENGTH),
  pagePath: z.string().startsWith('/').max(FEEDBACK_PAGE_PATH_MAX_LENGTH),
  viewport: z.string().regex(VIEWPORT_REGEX),
  element: pickedElementSchema.optional()
});

export const feedbackResultSchema = z.object({ issueNumber: z.number().int().positive() });
