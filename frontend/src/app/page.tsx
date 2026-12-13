import Link from 'next/link';

export default function HomePage() {
  return (
    <main className="center-screen">
      <section className="landing-shell">
        <div className="landing-copy">
          <Link href="/" className="brand">
            <span className="brand-mark">A</span>
            AuthSystem
          </Link>
          <div style={{ marginTop: '2.5rem' }}>
            <span className="eyebrow">
              <span className="eyebrow-dot" />
              Secure by design
            </span>
            <h1>One secure place for your account.</h1>
            <p className="muted">
              A simple, secure way to access your profile and manage your
              account. Sign in to pick up where you left off.
            </p>
            <div className="landing-actions">
              <Link href="/login" className="btn btn-primary">
                Sign in to your account
              </Link>
              <Link href="/register" className="btn btn-secondary">
                Create an account
              </Link>
            </div>
            <p className="landing-note">
              Protected sessions · Secure account access · Role-based features
            </p>
          </div>
        </div>

        <div className="landing-visual" aria-hidden="true">
          <div className="landing-orbit">
            <span className="brand-mark">A</span>
          </div>
          <div className="landing-floating-card top">
            <span className="landing-status-dot" />
            Private session
          </div>
          <div className="landing-floating-card bottom">
            <span className="user-avatar">U</span>
            Your account, protected
          </div>
        </div>
      </section>
    </main>
  );
}
