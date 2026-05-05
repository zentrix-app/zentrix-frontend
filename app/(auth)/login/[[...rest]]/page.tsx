import { LoginHero } from '@/components/auth/login-hero';
import { GoogleLoginButton } from '@/components/auth/google-login-button';

export default function LoginPage() {
  return (
    <div className="min-h-screen flex bg-[#fbfaf8] text-[#1d1d1f]">
      {/* LEFT - 50%: Auth Area */}
      <div className="w-full lg:w-[50%] flex flex-col p-8 sm:p-16 lg:p-24 relative z-10">
        {/* Logo */}
        <div className="mb-auto">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 bg-primary rounded-lg flex items-center justify-center text-white font-bold">Z</div>
            <span className="text-xl font-bold tracking-tight">Zentrix</span>
          </div>
        </div>

        {/* Auth Content */}
        <div className="flex-1 flex flex-col justify-center w-full">
          <div className="max-w-sm">
            <div className="space-y-6 mb-10">
              <h1 className="text-5xl font-serif font-medium tracking-tight leading-[1.1]">
                Think fast,<br />scale faster
              </h1>
              <p className="text-lg text-[#6e6e73] font-normal leading-relaxed">
                Empowering the next generation of referral networks and rebate automation.
              </p>
            </div>

            <div className="space-y-8">
              <div className="py-2">
                <GoogleLoginButton />
                
                <div className="mt-6">
                  <p className="text-[11px] text-[#86868b] leading-relaxed">
                    By continuing, you acknowledge you have read and agree to Zentrix&apos;s 
                    <a href="#" className="text-primary hover:underline ml-1">Terms of Service</a> and 
                    <a href="#" className="text-primary hover:underline ml-1">Privacy Policy</a>.
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button className="text-sm text-[#86868b] hover:text-[#1d1d1f] font-medium transition-colors flex items-center gap-2">
                  Learn more
                  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M6 9l6 6 6-6" />
                  </svg>
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Footer info */}
        <div className="mt-auto pt-8 border-t border-[#d2d2d7]/30 flex justify-between text-[11px] text-[#86868b]">
          <span>© 2026 Zentrix Inc.</span>
          <div className="flex gap-4">
            <a href="#" className="hover:text-[#1d1d1f]">Status</a>
            <a href="#" className="hover:text-[#1d1d1f]">Support</a>
          </div>
        </div>
      </div>

      {/* RIGHT - 50%: Onboarding Hero */}
      <div className="hidden lg:flex lg:w-[50%] bg-[#f5f5f7] relative overflow-hidden items-center justify-center p-12">
        <div className="w-full h-full max-w-2xl bg-[#fbfaf8] rounded-[2.5rem] border border-[#d2d2d7]/40 shadow-[0_24px_80px_rgba(0,0,0,0.06)] overflow-hidden relative">
          <LoginHero />
        </div>
      </div>
    </div>
  );
}