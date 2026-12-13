'use client';

import { useRouter } from 'next/navigation';
import { ReactNode, useEffect } from 'react';
import { useAuthStore } from '@/store/auth-store';

export function AuthGuard({ children }: { children: ReactNode }) {
  const router = useRouter();
  const user = useAuthStore((s) => s.user);
  const isInitialized = useAuthStore((s) => s.isInitialized);
  const isLoading = useAuthStore((s) => s.isLoading);
  const fetchMe = useAuthStore((s) => s.fetchMe);
  
  useEffect(() => {
    if (!isInitialized) {
      void fetchMe();
    }
  }, [isInitialized, fetchMe]);

  useEffect(() => {
    if (isInitialized && !isLoading && !user) {
      router.replace('/login');
    }
  }, [isInitialized, isLoading, user, router]);

  if (!isInitialized || isLoading || !user) {
    return (
      <div className="loading-screen">
        <div className="loading-card">
          <span className="spinner" aria-hidden="true" />
          <p className="muted">Verifying your session...</p>
        </div>
      </div>
    );
  }

  return <>{children}</>;
}
