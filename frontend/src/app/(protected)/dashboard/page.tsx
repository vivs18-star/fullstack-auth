'use client';

import Link from 'next/link';
import { useAuthStore } from '@/store/auth-store';

export default function DashboardPage() {
  const user = useAuthStore((s) => s.user);

  return (
    <div className="page-stack">
      <section className="welcome-panel">
        <div className="welcome-copy">
          <span className="eyebrow">
            <span className="eyebrow-dot" />
            Your workspace
          </span>
          <h1>Good to see you, {user?.name}.</h1>
          <p className="muted">
            Your account is ready. Jump back into your profile or explore the
            features available to you.
          </p>
          <div className="welcome-actions">
            <Link href="/profile" className="btn btn-primary">
              View your profile
            </Link>
            {user?.role === 'ADMIN' && (
              <Link href="/admin/users" className="btn btn-secondary">
                Open user directory
              </Link>
            )}
          </div>
        </div>
        <div className="welcome-art" aria-hidden="true">
          {user?.name.charAt(0) || 'A'}
        </div>
      </section>

      <section className="page-stack">
        <div className="section-heading">
          <div>
            <h2>Your account</h2>
            <p className="muted">Manage your details and access.</p>
          </div>
        </div>

        <div className="grid">
          <article className="card feature-card">
            <span className="feature-icon" aria-hidden="true">01</span>
            <h2>Your profile</h2>
            <p className="muted">
              Review your account details, role, and when you joined.
            </p>
            <Link href="/profile" className="btn btn-secondary">
              View profile
            </Link>
          </article>

          <article className="card feature-card">
            <span className="feature-icon" aria-hidden="true">02</span>
            <h2>Account access</h2>
            <p className="muted">
              You&apos;re signed in as a <strong>{user?.role}</strong> account.
              {user?.role === 'ADMIN'
                ? ' You can access the user directory.'
                : ' Your account is protected by role-based access.'}
            </p>
            {user?.role === 'ADMIN' ? (
              <Link href="/admin/users" className="btn btn-secondary">
                Open user directory
              </Link>
            ) : (
              <span className="role-pill">MEMBER ACCESS</span>
            )}
          </article>
        </div>
      </section>
    </div>
  );
}
