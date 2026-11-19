'use client';

import React from 'react';
import QueryProvider from './query-provider';
import { AuthProvider } from '@/lib/auth';

export default function Providers({
  children
}: {
  activeThemeValue?: string;
  children: React.ReactNode;
}) {
  return (
    <AuthProvider>
      <QueryProvider>{children}</QueryProvider>
    </AuthProvider>
  );
}
