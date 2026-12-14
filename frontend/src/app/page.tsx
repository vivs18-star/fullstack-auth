import Link from 'next/link';

export default function HomePage() {
  return (
    <main className="center-screen">
      <div className="card hero-card">
        <div className="brand-pill">Full-Stack Authentication System</div>
        <h1>Secure Session &amp; Role-Based Access</h1>
        <p className="muted">
          Built with Next.js App Router, Zustand, httpOnly JWT cookies, NestJS,
          TypeORM, and PostgreSQL.
        </p>

        <div className="feature-grid">
          <div className="feature-item">
            <strong>httpOnly Cookies</strong>
            <span className="muted">
              15m access + 7d rotating refresh tokens stored safely off localStorage.
            </span>
          </div>
          <div className="feature-item">
            <strong>Role-Based Access</strong>
            <span className="muted">
              ADMIN and USER roles enforced by NestJS guards and Next.js routes.
            </span>
          </div>
          <div className="feature-item">
            <strong>Brute-Force Protection</strong>
            <span className="muted">
              Login rate limiting blocks repeated failed sign-in attempts.
            </span>
          </div>
          <div className="feature-item">
            <strong>Transparent Refresh</strong>
            <span className="muted">
              Automatic session renewal on expired access tokens without re-login.
            </span>
          </div>
        </div>

        <div
          style={{
            display: 'flex',
            gap: '0.75rem',
            marginTop: '1.75rem',
            flexWrap: 'wrap',
          }}
        >
          <Link href="/login" className="btn btn-primary">
            Sign In
          </Link>
          <Link href="/register" className="btn btn-secondary">
            Create Account
          </Link>
          <Link href="/dashboard" className="btn btn-secondary">
            Open Dashboard
          </Link>
        </div>
      </div>
    </main>
  );
}
