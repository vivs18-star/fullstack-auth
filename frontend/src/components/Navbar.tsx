'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useAuthStore } from '@/store/auth-store';

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) {
    return parts[0].slice(0, 2).toUpperCase();
  }
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function Navbar() {
  const pathname = usePathname();
  const router = useRouter();
  const user = useAuthStore((s) => s.user);
  const logout = useAuthStore((s) => s.logout);
  const isLoading = useAuthStore((s) => s.isLoading);

  const handleLogout = async () => {
    await logout();
    router.replace('/login');
  };

  return (
    <header className="navbar">
      <div className="navbar-inner">
        <Link href="/dashboard" className="brand">
          <span className="brand-dot" />
          <span>AuthSystem</span>
        </Link>

        <nav className="nav-links">
          <Link
            href="/dashboard"
            className={pathname === '/dashboard' ? 'nav-link active' : 'nav-link'}
          >
            Dashboard
          </Link>
          <Link
            href="/profile"
            className={pathname === '/profile' ? 'nav-link active' : 'nav-link'}
          >
            Profile
          </Link>
          {user?.role === 'ADMIN' && (
            <Link
              href="/admin/users"
              className={
                pathname.startsWith('/admin') ? 'nav-link active' : 'nav-link'
              }
            >
              Users (Admin)
            </Link>
          )}
        </nav>

        <div className="nav-right">
          {user && (
            <div className="user-chip">
              <span className="avatar">{getInitials(user.name)}</span>
              <span>{user.name}</span>
              <span
                className={`role-badge ${
                  user.role === 'ADMIN' ? 'role-admin' : 'role-user'
                }`}
              >
                {user.role}
              </span>
            </div>
          )}
          <button
            type="button"
            onClick={handleLogout}
            disabled={isLoading}
            className="btn btn-secondary"
          >
            {isLoading ? 'Signing out...' : 'Logout'}
          </button>
        </div>
      </div>
    </header>
  );
}
