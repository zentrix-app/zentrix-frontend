import { useMutation } from '@tanstack/react-query';
import { feedbackService } from './service';
import type { FeedbackPayload } from './types';

export function useSubmitFeedback() {
  return useMutation({
    mutationFn: (payload: FeedbackPayload) => feedbackService.submit(payload)
  });
}
