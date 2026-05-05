'use client';

import { SignIn, SignUp } from '@clerk/nextjs';

interface GoogleLoginButtonProps {
  mode?: 'sign-in' | 'sign-up';
}

export function GoogleLoginButton({ mode = 'sign-in' }: GoogleLoginButtonProps) {
  const commonProps = {
    layout: {
      logoPlacement: 'none' as const,
      showOptionalFields: false,
      socialButtonsPlacement: 'top' as const,
      socialButtonsVariant: 'blockButton' as const,
    },
    appearance: {
      variables: {
        colorBackground: 'transparent',
        colorInputBackground: '#ffffff',
        colorInputText: '#1d1d1f',
        colorText: '#1d1d1f',
        colorTextSecondary: '#6e6e73',
        colorPlaceholderText: '#86868b',
        colorPrimary: '#0C5CAB',
        borderRadius: '12px',
        fontFamily: 'Inter, system-ui, sans-serif',
      },
      elements: {
        rootBox: 'w-full bg-transparent shadow-none',
        card: 'bg-transparent shadow-none border-none p-0 w-full overflow-visible',
        main: 'bg-transparent shadow-none p-0 gap-4',
        header: 'hidden',
        headerTitle: 'hidden',
        headerSubtitle: 'hidden',
        socialButtonsBlockButton: 'bg-white border border-[#d2d2d7] hover:bg-[#f5f5f7] hover:border-[#86868b] text-[#1d1d1f] rounded-xl transition-all py-3.5 shadow-sm h-12',
        socialButtonsBlockButtonText: 'text-[#1d1d1f] font-semibold text-base',
        socialButtonsProviderIcon: 'w-5 h-5',
        dividerRow: 'hidden',
        dividerLine: 'hidden',
        dividerText: 'hidden',
        formFieldRoot: 'hidden',
        formButtonPrimary: 'hidden',
        footer: 'hidden !important',
        footerAction: 'hidden !important',
        footerActionLink: 'hidden !important',
        identityPreview: 'hidden',
        identityPreviewText: 'hidden',
        identityPreviewEditButton: 'hidden',
        internal: 'hidden !important',
      },
    },
  };

  return (
    <div className="w-full">
      <style>{`
        .cl-footer, 
        .cl-internal-ph726s, 
        .cl-internal-1dauvpw,
        .cl-internal-18u80d9,
        .cl-internal-488p4l { 
          display: none !important; 
        }
        .cl-card, .cl-rootBox, .cl-main {
          background: transparent !important;
          box-shadow: none !important;
          border: none !important;
        }
      `}</style>
      
      {mode === 'sign-in' ? (
        <SignIn {...commonProps} path="/login" signUpUrl="/register" fallbackRedirectUrl="/" />
      ) : (
        <SignUp {...commonProps} path="/register" signInUrl="/login" fallbackRedirectUrl="/" />
      )}
    </div>
  );
}