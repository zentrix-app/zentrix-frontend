'use client';

import { useAuth } from '@/lib/hooks/use-auth';
import { useUIStore } from '@/lib/stores/ui-store';

export function Header() {
  const { user, logout } = useAuth();
  const { toggleSidebar } = useUIStore();

  return (
    <header className="sticky top-0 z-30 bg-surface-raised border-b border-border">
      <div className="flex items-center justify-between px-4 py-3">
        <button
          onClick={toggleSidebar}
          className="lg:hidden p-2 rounded-lg hover:bg-surface-overlay"
          aria-label="Toggle sidebar"
        >
          <svg className="w-5 h-5 text-text" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
          </svg>
        </button>

        <div className="flex items-center gap-4">
          {user && (
            <div className="flex items-center gap-3">
              <div className="hidden sm:block text-right">
                <p className="text-sm font-medium text-text">{user.name}</p>
                <p className="text-xs text-text-subtle">{user.email}</p>
              </div>
              <button
                onClick={logout}
                className="text-sm text-text-muted hover:text-text"
              >
                Sign Out
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}