import type * as React from 'react';
import { AuthContext } from '@/lib/auth';
import { SessionAccess } from '@/lib/auth/session-access';

const noop = async () => {};
const VALUE = {
  user: null,
  isLoading: false,
  isAuthenticated: false,
  access: SessionAccess.ACTIVE,
  login: async () => true,
  register: async () => true,
  logout: noop,
  refreshUser: noop
};

/** Signed-out auth context for views that read the user. */
export const withAuth = (element: React.ReactElement) => (
  <AuthContext.Provider value={VALUE}>{element}</AuthContext.Provider>
);
