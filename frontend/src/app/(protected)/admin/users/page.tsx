'use client';

import { useEffect, useState } from 'react';
import { ApiError, apiRequest } from '@/lib/api-client';
import { useAuthStore } from '@/store/auth-store';
import { UserProfile } from '@/types/auth';

function BanIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <circle cx="12" cy="12" r="10" />
      <path d="m4.9 4.9 14.2 14.2" />
    </svg>
  );
}

function CheckCircleIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
      <path d="m9 11 3 3L22 4" />
    </svg>
  );
}

function MailSendIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect width="20" height="16" x="2" y="4" rx="2" />
      <path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7" />
    </svg>
  );
}

function TrashIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M3 6h18" />
      <path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6" />
      <path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2" />
      <line x1="10" x2="10" y1="11" y2="17" />
      <line x1="14" x2="14" y1="11" y2="17" />
    </svg>
  );
}

function CloseIcon() {
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M18 6 6 18" />
      <path d="m6 6 12 12" />
    </svg>
  );
}

export default function AdminUsersPage() {
  const currentUser = useAuthStore((s) => s.user);
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busyUserId, setBusyUserId] = useState<string | null>(null);
  const [actionMessage, setActionMessage] = useState<string | null>(null);
  const [sharedLink, setSharedLink] = useState<{
    email: string;
    url: string;
  } | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<UserProfile | null>(null);

  useEffect(() => {
    let active = true;

    async function loadUsers() {
      if (currentUser?.role !== 'ADMIN') {
        setError('403 Forbidden: Admin role is required to view the user directory.');
        setIsLoading(false);
        return;
      }

      try {
        const data = await apiRequest<{ users: UserProfile[] }>('/users');
        if (active) {
          setUsers(data.users);
        }
      } catch (err) {
        if (active) {
          const message =
            err instanceof ApiError ? err.message : 'Failed to load users';
          setError(message);
        }
      } finally {
        if (active) {
          setIsLoading(false);
        }
      }
    }

    void loadUsers();
    return () => {
      active = false;
    };
  }, [currentUser]);

  const handleToggleStatus = async (target: UserProfile) => {
    setBusyUserId(target.id);
    setError(null);
    setActionMessage(null);

    try {
      const data = await apiRequest<{ message: string; user: UserProfile }>(
        `/users/${target.id}/status`,
        {
          method: 'PATCH',
          body: JSON.stringify({ isActive: !target.isActive }),
        },
      );
      setUsers((prev) =>
        prev.map((u) => (u.id === target.id ? data.user : u)),
      );
      setActionMessage(data.message);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to update status');
    } finally {
      setBusyUserId(null);
    }
  };

  const handleResendVerification = async (target: UserProfile) => {
    setBusyUserId(target.id);
    setError(null);
    setActionMessage(null);
    setSharedLink(null);

    try {
      const data = await apiRequest<{
        message: string;
        email: string;
        verificationLink: string;
      }>(`/users/${target.id}/resend-verification`, { method: 'POST' });

      setActionMessage(data.message);
      setSharedLink({ email: data.email, url: data.verificationLink });
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : 'Failed to regenerate verification link',
      );
    } finally {
      setBusyUserId(null);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) {
      return;
    }

    const target = deleteTarget;
    setBusyUserId(target.id);
    setError(null);
    setActionMessage(null);

    try {
      await apiRequest<{ message: string }>(`/users/${target.id}`, {
        method: 'DELETE',
      });
      setUsers((prev) => prev.filter((u) => u.id !== target.id));
      setActionMessage(`User removed (${target.email})`);
      setDeleteTarget(null);
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : 'Failed to remove user',
      );
    } finally {
      setBusyUserId(null);
    }
  };

  return (
    <div className="card">
      <div className="brand-pill">RBAC Protected</div>
      <h1>User Management (Admin Only)</h1>
      <p className="muted">
        Manage account status, reshare email verification links, or remove users.
      </p>

      {isLoading && (
        <div style={{ textAlign: 'center', padding: '1.5rem 0' }}>
          <div className="spinner-dark" />
          <p className="muted">Loading users...</p>
        </div>
      )}

      {actionMessage && (
        <div className="alert alert-success" role="status">
          {actionMessage}
        </div>
      )}

      {sharedLink && (
        <div className="alert alert-success" style={{ wordBreak: 'break-all' }}>
          <strong>Verification Link for {sharedLink.email}:</strong>{' '}
          <a href={sharedLink.url} target="_blank" rel="noreferrer">
            {sharedLink.url}
          </a>
        </div>
      )}

      {error && (
        <div className="alert alert-error" role="alert">
          {error}
        </div>
      )}

      {!isLoading && (!error || users.length > 0) && (
        <div className="table-wrapper">
          <table>
            <thead>
              <tr>
                <th>Name</th>
                <th>Email</th>
                <th>Role</th>
                <th>Status</th>
                <th>Verified</th>
                <th>Created</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {users.map((u) => {
                const isSelf = u.id === currentUser?.id;
                const isBusy = busyUserId === u.id;
                const statusTooltip = isSelf
                  ? 'Current admin account'
                  : u.isActive
                    ? 'Deactivate user'
                    : 'Activate user';
                const deleteTooltip = isSelf
                  ? 'Current admin account'
                  : 'Remove user';

                return (
                  <tr key={u.id}>
                    <td>
                      <strong>{u.name}</strong>
                    </td>
                    <td>{u.email}</td>
                    <td>
                      <span
                        className={`role-badge ${
                          u.role === 'ADMIN' ? 'role-admin' : 'role-user'
                        }`}
                      >
                        {u.role}
                      </span>
                    </td>
                    <td>
                      <span
                        className={`role-badge ${
                          u.isActive ? 'status-active' : 'status-inactive'
                        }`}
                      >
                        {u.isActive ? 'Active' : 'Deactivated'}
                      </span>
                    </td>
                    <td>{u.isEmailVerified ? 'Yes' : 'Pending'}</td>
                    <td>{new Date(u.createdAt).toLocaleDateString()}</td>
                    <td>
                      <div className="action-group">
                        <button
                          type="button"
                          className={`icon-btn ${
                            u.isActive ? 'icon-btn-warning' : 'icon-btn-success'
                          }`}
                          disabled={isSelf || isBusy}
                          onClick={() => handleToggleStatus(u)}
                          data-tooltip={statusTooltip}
                          aria-label={statusTooltip}
                        >
                          {u.isActive ? <BanIcon /> : <CheckCircleIcon />}
                        </button>

                        {!u.isEmailVerified && u.isActive && (
                          <button
                            type="button"
                            className="icon-btn icon-btn-primary"
                            disabled={isBusy}
                            onClick={() => handleResendVerification(u)}
                            data-tooltip="Reshare verification link"
                            aria-label="Reshare verification link"
                          >
                            <MailSendIcon />
                          </button>
                        )}

                        <button
                          type="button"
                          className="icon-btn icon-btn-danger"
                          disabled={isSelf || isBusy}
                          onClick={() => setDeleteTarget(u)}
                          data-tooltip={deleteTooltip}
                          aria-label={deleteTooltip}
                        >
                          <TrashIcon />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {deleteTarget && (
        <div
          className="modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby="delete-modal-title"
          onClick={() => {
            if (!busyUserId) setDeleteTarget(null);
          }}
        >
          <div className="modal-card" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <div className="modal-icon icon-btn-danger">
                <TrashIcon />
              </div>
              <div>
                <h2 id="delete-modal-title" style={{ marginBottom: 0 }}>
                  Remove User
                </h2>
                <p className="muted" style={{ fontSize: '0.84rem' }}>
                  {deleteTarget.email}
                </p>
              </div>
            </div>

            <p className="muted">
              Are you sure you want to remove <strong>{deleteTarget.name}</strong>?
              Their active sessions will be revoked immediately.
            </p>

            <div className="modal-actions">
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                disabled={Boolean(busyUserId)}
                onClick={() => setDeleteTarget(null)}
                aria-label="Cancel"
              >
                <CloseIcon />
                <span>Cancel</span>
              </button>
              <button
                type="button"
                className="btn btn-danger btn-sm"
                disabled={Boolean(busyUserId)}
                onClick={handleConfirmDelete}
                aria-label="Confirm remove user"
              >
                <TrashIcon />
                <span>{busyUserId ? 'Removing...' : 'Remove'}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
