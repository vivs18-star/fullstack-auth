'use client';

import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { FormEvent, Suspense, useEffect, useState } from 'react';
import { useAuthStore } from '@/store/auth-store';

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const registered = searchParams.get('registered') === '1';

  const login = useAuthStore((s) => s.login);
  const isLoading = useAuthStore((s) => s.isLoading);
  const apiError = useAuthStore((s) => s.error);
  const clearError = useAuthStore((s) => s.clearError);

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [validationError, setValidationError] = useState<string | null>(null);

  useEffect(() => {
    clearError();
  }, [clearError]);

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setValidationError(null);

    const trimmedEmail = email.trim();
    if (!trimmedEmail || !trimmedEmail.includes('@')) {
      setValidationError('Please enter a valid email address');
      return;
    }
    if (!password) {
      setValidationError('Please enter your password');
      return;
    }

    const ok = await login(trimmedEmail, password);
    if (ok) {
      router.replace('/dashboard');
    }
  };

  const errorMessage = validationError ?? apiError;

  return (
    <main className="center-screen auth-screen">
      <section className="auth-shell">
        <aside className="auth-aside">
          <Link href="/" className="brand auth-brand">
            <span className="brand-mark">A</span>
            AuthSystem
          </Link>
          <div className="auth-aside-copy">
            <span className="eyebrow">
              <span className="eyebrow-dot" />
              Welcome back
            </span>
            <h1>Your account, right where you left it.</h1>
            <p>Sign in securely to continue to your profile and workspace.</p>
          </div>
          <div className="auth-highlights">
            <div className="auth-highlight">
              <span className="auth-highlight-mark">✓</span>
              Protected account access
            </div>
            <div className="auth-highlight">
              <span className="auth-highlight-mark">✓</span>
              Secure session handling
            </div>
          </div>
        </aside>

        <div className="auth-content">
          <div className="auth-card">
            <span className="eyebrow">Sign in</span>
            <h1>Welcome back</h1>
            <p className="muted">Enter your details to access your account.</p>

            {registered && (
              <div className="alert alert-success" role="status">
                Account created successfully. You can now sign in.
              </div>
            )}

            {errorMessage && (
              <div className="alert alert-error" role="alert">
                {errorMessage}
              </div>
            )}

            <form onSubmit={handleSubmit} noValidate>
              <div className="form-group">
                <label htmlFor="email">Email address</label>
                <input
                  id="email"
                  type="email"
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  disabled={isLoading}
                  required
                />
              </div>

              <div className="form-group">
                <label htmlFor="password">Password</label>
                <div className="password-input-wrap">
                  <input
                    id="password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter your password"
                    disabled={isLoading}
                    required
                  />
                  <button
                    type="button"
                    className="password-toggle"
                    onClick={() => setShowPassword((visible) => !visible)}
                    disabled={isLoading}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    aria-pressed={showPassword}
                    title={showPassword ? 'Hide password' : 'Show password'}
                  >
                    {showPassword ? (
                      <svg viewBox="0 0 24 24" aria-hidden="true">
                        <path d="M3 3l18 18M10.6 10.7a2 2 0 002.7 2.7M9.5 5.2A10.8 10.8 0 0112 4.8c5.5 0 9 7.2 9 7.2a16.7 16.7 0 01-2.2 3M6.7 6.7C4.4 8.2 3 12 3 12s3.5 7.2 9 7.2a9.7 9.7 0 004-.9" />
                      </svg>
                    ) : (
                      <svg viewBox="0 0 24 24" aria-hidden="true">
                        <path d="M3 12s3.5-7.2 9-7.2S21 12 21 12s-3.5 7.2-9 7.2S3 12 3 12z" />
                        <circle cx="12" cy="12" r="2.7" />
                      </svg>
                    )}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                className="btn btn-primary full-width"
                disabled={isLoading}
              >
                {isLoading ? 'Signing in...' : 'Sign in'}
              </button>
            </form>

            <p className="auth-footer">
              Don&apos;t have an account? <Link href="/register">Create one</Link>
            </p>
          </div>
        </div>
      </section>
    </main>
  );
}

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <main className="loading-screen">
          <div className="loading-card">
            <span className="spinner" aria-hidden="true" />
            <p className="muted">Loading sign-in form...</p>
          </div>
        </main>
      }
    >
      <LoginForm />
    </Suspense>
  );
}
