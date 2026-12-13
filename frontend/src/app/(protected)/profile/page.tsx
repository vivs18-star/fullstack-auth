'use client';

import { useAuthStore } from '@/store/auth-store';

export default function ProfilePage() {
  const user = useAuthStore((s) => s.user);

  if (!user) {
    return null;
  }

  const formattedDate = new Date(user.createdAt).toLocaleString();

  return (
    <div className="page-stack">
      <div className="page-heading">
        <div>
          <span className="eyebrow">Your account</span>
          <h1 style={{ marginTop: '0.45rem' }}>Profile</h1>
          <p className="muted">Your account details in one place.</p>
        </div>
      </div>

      <section className="card profile-card">
        <div className="profile-banner">
          <span className="user-avatar" aria-hidden="true">
            {user.name.charAt(0)}
          </span>
          <div>
            <h2>{user.name}</h2>
            <p>{user.email}</p>
          </div>
          <span className={`role-pill${user.role === 'ADMIN' ? ' admin-role' : ''}`} style={{ marginLeft: 'auto' }}>
            {user.role}
          </span>
        </div>

        <div className="detail-list">
          <div className="detail-row">
            <span className="muted">Full name</span>
            <strong>{user.name}</strong>
          </div>
          <div className="detail-row">
            <span className="muted">Email address</span>
            <strong>{user.email}</strong>
          </div>
          <div className="detail-row">
            <span className="muted">Account type</span>
            <strong>{user.role === 'ADMIN' ? 'Administrator' : 'Member'}</strong>
          </div>
          <div className="detail-row">
            <span className="muted">Member since</span>
            <strong>{formattedDate}</strong>
          </div>
        </div>
      </section>
    </div>
  );
}
