'use client';

import { useAuthStore } from '@/store/auth-store';

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) {
    return parts[0].slice(0, 2).toUpperCase();
  }
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export default function ProfilePage() {
  const user = useAuthStore((s) => s.user);

  if (!user) {
    return null;
  }

  const formattedDate = new Date(user.createdAt).toLocaleString();

  return (
    <div className="card" style={{ maxWidth: 680 }}>
      <div className="profile-header">
        <div className="avatar avatar-lg">{getInitials(user.name)}</div>
        <div>
          <h1 style={{ marginBottom: '0.2rem' }}>{user.name}</h1>
          <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
            <span
              className={`role-badge ${
                user.role === 'ADMIN' ? 'role-admin' : 'role-user'
              }`}
            >
              {user.role}
            </span>
            <span
              className={`role-badge ${
                user.isEmailVerified ? 'alert-success' : 'alert-error'
              }`}
              style={{ marginTop: 0, padding: '0.2rem 0.55rem', borderRadius: 999 }}
            >
              {user.isEmailVerified ? 'Email Verified' : 'Email Unverified'}
            </span>
          </div>
        </div>
      </div>

      <div className="detail-list">
        <div className="detail-row">
          <span className="muted">Full Name</span>
          <strong>{user.name}</strong>
        </div>
        <div className="detail-row">
          <span className="muted">Email Address</span>
          <strong>{user.email}</strong>
        </div>
        <div className="detail-row">
          <span className="muted">Role</span>
          <strong>{user.role}</strong>
        </div>
        <div className="detail-row">
          <span className="muted">Email Status</span>
          <strong>
            {user.isEmailVerified && user.emailVerifiedAt
              ? `Verified on ${new Date(user.emailVerifiedAt).toLocaleString()}`
              : 'Pending Verification'}
          </strong>
        </div>
        <div className="detail-row">
          <span className="muted">Account Created</span>
          <strong>{formattedDate}</strong>
        </div>
      </div>
    </div>
  );
}
