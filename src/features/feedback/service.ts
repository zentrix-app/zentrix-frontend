import { BaseService } from '@/lib/services/base.service';
import { parseResponse } from '@/lib/services/parse';
import { FEEDBACK_API_PATH } from './constants';
import { feedbackResultSchema } from './schema';
import type { FeedbackPayload, FeedbackResult } from './types';

export class FeedbackService extends BaseService {
  constructor() {
    super(FEEDBACK_API_PATH);
  }

  async submit(payload: FeedbackPayload): Promise<FeedbackResult> {
    return parseResponse(feedbackResultSchema, await this.post<unknown>('', payload), 'feedback');
  }
}

export const feedbackService = new FeedbackService();
