import { LoginHero } from '@/components/auth/login-hero';
import { GoogleLoginButton } from '@/components/auth/google-login-button';

export default function RegisterPage() {
  return (
    <div className="min-h-screen flex">
      {/* LEFT - 60%: Animated Hero Panel */}
      <div className="hidden lg:flex lg:w-[60%] relative overflow-hidden bg-surface">
        <LoginHero />
      </div>

      {/* RIGHT - 40%: Register Form */}
      <div className="w-full lg:w-[40%] flex items-center justify-center p-6 sm:p-12 bg-surface-raised">
        <div className="w-full max-w-sm space-y-8">
          {/* Branding */}
          <div className="text-center lg:text-left">
            <h1 className="text-3xl font-bold text-text">Zentrix CRM</h1>
            <p className="mt-2 text-sm text-text-muted">
              Start managing your referrals today
            </p>
          </div>

          {/* Google OAuth */}
          <div className="space-y-4">
            <GoogleLoginButton />
            <p className="text-xs text-center text-text-subtle">
              By continuing, you agree to our Terms of Service and Privacy Policy
            </p>
          </div>

          {/* Sign in link */}
          <p className="text-sm text-center text-text-muted">
            Already have an account?{' '}
            <a href="/login" className="text-primary hover:text-primary-hover font-medium">
              Sign in
            </a>
          </p>
        </div>
      </div>
    </div>
  );
}