import { z } from 'zod';

export const ssoAuthorizationSchema = z.object({
  authorization_url: z.string().min(1),
  login_ticket: z.string().min(1)
});
