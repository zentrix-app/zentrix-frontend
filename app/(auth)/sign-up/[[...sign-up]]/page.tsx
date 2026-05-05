// Minimal stub — Clerk needs <SignUp> mounted for OAuth flow.
// Disable Google for sign-up in Clerk Dashboard so this page shows no providers.
import { SignUp } from '@clerk/nextjs';

export default function SignUpPage() {
  return <SignUp />;
}
