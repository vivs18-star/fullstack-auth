'use client';

import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { FormEvent, Suspense, useEffect, useState } from 'react';
import { useAuthStore } from '@/store/auth-store';

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const registered = searchParams.get('registered') === '1';
  const verified = searchParams.get('verified') === '1';
  const passwordReset = searchParams.get('reset') === '1';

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
    if (!trimmedEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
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
    <main className="center-screen">
      <div className="card auth-card">
        <div className="brand-pill">Secure Login</div>
        <h1>Welcome Back</h1>
        <p className="muted">Sign in to access your dashboard and profile.</p>

        {verified && (
          <div className="alert alert-success">
            Email verified successfully! You can now sign in to your account.
          </div>
        )}

        {registered && (
          <div className="alert alert-success">
            Account created! Enter the 6-digit OTP on the verification page, then
            sign in below.
          </div>
        )}

        {passwordReset && (
          <div className="alert alert-success">
            Your password has been updated. Please sign in with your new password.
          </div>
        )}

        {errorMessage && (
          <div className="alert alert-error" role="alert">
            {errorMessage}
          </div>
        )}

        <form onSubmit={handleSubmit} noValidate>
          <div className="form-group">
            <label htmlFor="email">Email Address</label>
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
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
              }}
            >
              <label htmlFor="password" style={{ marginBottom: 0 }}>
                Password
              </label>
              <Link href="/forgot-password" style={{ fontSize: '0.82rem' }}>
                Forgot password?
              </Link>
            </div>
            <div className="input-wrapper" style={{ marginTop: '0.4rem' }}>
              <input
                id="password"
                type={showPassword ? 'text' : 'password'}
                className="input-with-toggle"
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your password"
                disabled={isLoading}
                required
              />
              <button
                type="button"
                className="toggle-password"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
              >
                {showPassword ? 'Hide' : 'Show'}
              </button>
            </div>
          </div>

          <button
            type="submit"
            className="btn btn-primary full-width"
            disabled={isLoading}
          >
            {isLoading && <span className="spinner" />}
            {isLoading ? 'Signing in...' : 'Sign In'}
          </button>
        </form>

        <p className="muted" style={{ marginTop: '1.25rem', textAlign: 'center' }}>
          Don&apos;t have an account? <Link href="/register">Create account</Link>
        </p>
      </div>
    </main>
  );
}

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <main className="center-screen">
          <div className="card auth-card" style={{ textAlign: 'center' }}>
            <div className="spinner-dark" />
            <p className="muted">Loading sign-in form...</p>
          </div>
        </main>
      }
    >
      <LoginForm />
    </Suspense>
  );
}
