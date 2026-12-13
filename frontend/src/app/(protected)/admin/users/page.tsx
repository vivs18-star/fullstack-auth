'use client';

import { useEffect, useState } from 'react';
import { ApiError, apiRequest } from '@/lib/api-client';
import { useAuthStore } from '@/store/auth-store';
import { UserProfile } from '@/types/auth';

export default function AdminUsersPage() {
  const currentUser = useAuthStore((s) => s.user);
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    async function loadUsers() {
      if (currentUser?.role !== 'ADMIN') {
        setError('403 Forbidden: Admin role is required to view the user list.');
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

  return (
    <div className="page-stack">
      <div className="page-heading">
        <div>
          <span className="eyebrow">Administration</span>
          <h1 style={{ marginTop: '0.45rem' }}>User directory</h1>
          <p className="muted">Review registered accounts and their roles.</p>
        </div>
        {!isLoading && !error && (
          <span className="role-pill">{users.length} USERS</span>
        )}
      </div>

      <section className="card directory-card">
        {isLoading && (
          <div className="loading-card" style={{ border: 0, boxShadow: 'none', padding: '0.5rem 0' }}>
            <span className="spinner" aria-hidden="true" />
            <p className="muted">Loading users...</p>
          </div>
        )}

        {error && (
          <div className="alert alert-error" role="alert">
            {error}
          </div>
        )}

        {!isLoading && !error && users.length === 0 && (
          <p className="muted">No users have registered yet.</p>
        )}

        {!isLoading && !error && users.length > 0 && (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Email</th>
                  <th>Role</th>
                  <th>Joined</th>
                </tr>
              </thead>
              <tbody>
                {users.map((u) => (
                  <tr key={u.id}>
                    <td>
                      <span className="table-user">
                        <span className="user-avatar" aria-hidden="true">
                          {u.name.charAt(0)}
                        </span>
                        {u.name}
                      </span>
                    </td>
                    <td>{u.email}</td>
                    <td>
                      <span className={`role-pill${u.role === 'ADMIN' ? ' admin-role' : ''}`}>
                        {u.role}
                      </span>
                    </td>
                    <td>{new Date(u.createdAt).toLocaleDateString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
