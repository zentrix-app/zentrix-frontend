import type { NextRequest, NextResponse } from 'next/server';
import { feedbackPayloadSchema } from '@/features/feedback/schema';
import { isFeedbackEnabled } from '@/features/feedback/server/is-feedback-enabled';
import { AUTH_COOKIES } from '@/lib/auth/constants';
import { decodeTokenClaims, isTokenExpired, subjectFromClaims } from '@/lib/auth/jwt';
import { errorResponse, successResponse } from '@/lib/gateway/response';
import { fetchUserProfile, ProfileRefusedError } from '../auth/_lib/backend';
import { createIssue, readGithubConfig } from './_lib/github';
import { buildIssueContent } from './_lib/issue-content';
import { isRateLimited } from './_lib/rate-limit';

export async function POST(req: NextRequest): Promise<NextResponse> {
  if (!isFeedbackEnabled()) return errorResponse('Not found', 404, 'NOT_FOUND');

  const token = req.cookies.get(AUTH_COOKIES.ACCESS_TOKEN)?.value;
  const claims = decodeTokenClaims(token);
  if (!token || !claims || isTokenExpired(claims)) {
    return errorResponse('Authentication required', 401, 'UNAUTHORIZED');
  }

  const payload = feedbackPayloadSchema.safeParse(await req.json().catch(() => null));
  if (!payload.success) return errorResponse('Invalid feedback', 400, 'INVALID_FEEDBACK');

  const github = readGithubConfig();
  if (!github) return errorResponse('Feedback is not configured', 503, 'NOT_CONFIGURED');

  // Claims are only decoded here; the backend is what verifies the token signature
  try {
    if (!(await fetchUserProfile(token))) {
      return errorResponse('Could not verify the session', 503, 'SESSION_UNVERIFIED');
    }
  } catch (error: unknown) {
    if (!(error instanceof ProfileRefusedError)) throw error;
    return errorResponse('Session refused', error.status, 'SESSION_REFUSED');
  }

  if (await isRateLimited(subjectFromClaims(claims))) {
    return errorResponse('Too many feedback submissions', 429, 'RATE_LIMITED');
  }

  try {
    const content = buildIssueContent(payload.data, claims, req.headers.get('user-agent'));
    return successResponse({ issueNumber: await createIssue(github, content) }, 201);
  } catch (error: unknown) {
    // Production strips console calls, so the response carries the cause
    const reason = error instanceof Error ? error.message : 'Unknown error';
    return errorResponse(`Could not create the issue: ${reason}`, 502, 'ISSUE_CREATE_FAILED');
  }
}
