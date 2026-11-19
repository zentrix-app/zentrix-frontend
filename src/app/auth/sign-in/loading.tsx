import { LoginFormSkeleton } from '@/features/auth/components/login-form-skeleton';

export default function SignInLoading() {
  return (
    <div className='flex min-h-dvh w-full items-center justify-center p-4 bg-background'>
      <LoginFormSkeleton />
    </div>
  );
}
