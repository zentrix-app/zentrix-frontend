'use client';

import { SignIn } from '@clerk/nextjs';

export function GoogleLoginButton() {
  return (
    <SignIn
      routing="path"
      path="/login"
      signUpUrl="/register"
      fallbackRedirectUrl="/"
      appearance={{
        variables: {
          colorBackground: '#111113',
          colorInputBackground: '#18181b',
          colorInputText: '#fafafa',
          colorText: '#fafafa',
          colorTextSecondary: '#a1a1aa',
          colorPlaceholderText: '#71717a',
          colorPrimary: '#0C5CAB',
          borderRadius: '10px',
          fontFamily: 'IBM Plex Sans, system-ui, sans-serif',
        },
        elements: {
          card: 'bg-surface-raised border border-border shadow-none rounded-2xl',
          headerTitle: 'hidden',
          headerSubtitle: 'hidden',
          formButtonPrimary: 'bg-primary hover:bg-primary-hover text-white font-medium py-3 rounded-lg transition-colors',
          socialButtonsBlockButton: 'bg-surface-overlay border border-border hover:bg-border text-text rounded-lg transition-colors',
          socialButtonsBlockButtonText: 'text-text font-medium',
          dividerLine: 'bg-border',
          dividerText: 'text-text-subtle text-xs',
          formFieldInput: 'bg-surface-overlay border border-border text-text rounded-lg focus:border-primary transition-colors',
          formFieldLabel: 'text-text-muted text-xs font-medium mb-1',
          footerActionLink: 'text-primary hover:text-primary-hover text-sm',
          identityPreviewText: 'text-text text-sm',
          identityPreviewEditButton: 'text-primary text-sm hover:text-primary-hover',
          formFieldRoot: 'mb-4',
          formFieldInputWrapper: 'mt-1',
          otpCodeFieldInput: 'bg-surface-overlay border border-border text-text rounded-lg',
        },
      }}
    />
  );
}