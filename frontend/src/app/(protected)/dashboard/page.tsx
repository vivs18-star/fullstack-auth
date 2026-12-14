'use client';

import Link from 'next/link';
import { useState } from 'react';
import { useAuthStore } from '@/store/auth-store';

export default function DashboardPage() {
  const user = useAuthStore((s) => s.user);
  const resendVerification = useAuthStore((s) => s.resendVerification);

  const [resendStatus, setResendStatus] = useState<string | null>(null);
  const [resending, setResending] = useState(false);

  const handleResend = async () => {
    setResending(true);
    setResendStatus(null);
    const msg = await resendVerification();
    setResendStatus(msg ?? 'Could not resend verification link.');
    setResending(false);
  };

  return (
    <div>
      {!user?.isEmailVerified && (
        <div
          className="card"
          style={{
            marginBottom: '1.25rem',
            borderColor: '#f59e0b',
            background: '#fffbeb',
          }}
        >
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              gap: '1rem',
              flexWrap: 'wrap',
            }}
          >
            <div>
              <strong style={{ color: '#92400e' }}>
                Email Not Verified — Limited Access Active
              </strong>
              <p className="muted" style={{ marginTop: '0.2rem' }}>
                Verify your email via the link logged in the backend console to
                unlock all account features.
              </p>
            </div>
            <button
              type="button"
              className="btn btn-primary"
              onClick={handleResend}
              disabled={resending}
            >
              {resending ? 'Sending...' : 'Resend Verification Link'}
            </button>
          </div>
          {resendStatus && (
            <p
              style={{
                marginTop: '0.65rem',
                fontSize: '0.88rem',
                color: '#92400e',
              }}
            >
              {resendStatus}
            </p>
          )}
        </div>
      )}

      <div className="card">
        <div className="brand-pill">Authenticated Dashboard</div>
        <h1>Welcome back, {user?.name}</h1>
        <p className="muted">
          Your session is protected with httpOnly JWT cookies, database-backed
          refresh rotation, and role-based access control.
        </p>
      </div>

      <div className="grid">
        <div className="card">
          <div className="stat-label">Profile &amp; Account</div>
          <div className="stat-value">{user?.email}</div>
          <p className="muted">
            View your name, email, verification status, and account creation date.
          </p>
          <div style={{ marginTop: '1rem' }}>
            <Link href="/profile" className="btn btn-primary">
              Open Profile
            </Link>
          </div>
        </div>

        <div className="card">
          <div className="stat-label">Role-Based Access</div>
          <div className="stat-value">Role: {user?.role}</div>
          <p className="muted">
            {user?.role === 'ADMIN'
              ? 'Manage user status, verification links, and access across the system.'
              : 'Admin users can manage accounts in the user directory.'}
          </p>
          <div style={{ marginTop: '1rem' }}>
            <Link href="/admin/users" className="btn btn-secondary">
              {user?.role === 'ADMIN' ? 'Manage Users' : 'Try Admin Directory'}
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
