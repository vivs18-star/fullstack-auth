'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useAuthStore } from '@/store/auth-store';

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
          <span className="brand-mark">A</span>
          AuthSystem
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
              <span className="user-avatar" aria-hidden="true">
                {user.name.charAt(0)}
              </span>
              <span className="user-chip-copy">
                <strong>{user.name}</strong>
                <span>{user.role === 'ADMIN' ? 'Administrator' : 'Member'}</span>
              </span>
            </div>
          )}
          <button
            type="button"
            onClick={handleLogout}
            disabled={isLoading}
            className="btn btn-secondary"
            aria-label="Log out of your account"
          >
            {isLoading ? 'Signing out...' : 'Logout'}
          </button>
        </div>
      </div>
    </header>
  );
}
