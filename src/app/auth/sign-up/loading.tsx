import { RegisterFormSkeleton } from '@/features/auth/components/register-form-skeleton';

export default function SignUpLoading() {
  return (
    <div className='flex min-h-dvh w-full items-center justify-center p-4 bg-background'>
      <RegisterFormSkeleton />
    </div>
  );
}
