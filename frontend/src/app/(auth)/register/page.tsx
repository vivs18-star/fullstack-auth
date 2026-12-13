'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { FormEvent, useEffect, useState } from 'react';
import { useAuthStore } from '@/store/auth-store';

interface FormErrors {
  name?: string;
  email?: string;
  password?: string;
}

const PASSWORD_PATTERN = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).{8,}$/;

export default function RegisterPage() {
  const router = useRouter();
  const register = useAuthStore((s) => s.register);
  const isLoading = useAuthStore((s) => s.isLoading);
  const apiError = useAuthStore((s) => s.error);
  const clearError = useAuthStore((s) => s.clearError);

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<FormErrors>({});

  useEffect(() => {
    clearError();
  }, [clearError]);

  const validate = (): FormErrors => {
    const errors: FormErrors = {};
    if (name.trim().length < 2) {
      errors.name = 'Name must be at least 2 characters long';
    }
    if (!email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      errors.email = 'Please enter a valid email address';
    }
    if (!PASSWORD_PATTERN.test(password)) {
      errors.password =
        'Password must be at least 8 characters and include uppercase, lowercase, and a number';
    }
    return errors;
  };

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const errors = validate();
    setFieldErrors(errors);

    if (Object.keys(errors).length > 0) {
      return;
    }

    const ok = await register(name.trim(), email.trim(), password);
    if (ok) {
      router.replace('/login?registered=1');
    }
  };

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
              Get started
            </span>
            <h1>A better home for your account.</h1>
            <p>Create your account and keep everything secure from day one.</p>
          </div>
          <div className="auth-highlights">
            <div className="auth-highlight">
              <span className="auth-highlight-mark">✓</span>
              Quick, secure registration
            </div>
            <div className="auth-highlight">
              <span className="auth-highlight-mark">✓</span>
              Your details stay protected
            </div>
          </div>
        </aside>

        <div className="auth-content">
          <div className="auth-card">
            <span className="eyebrow">Create account</span>
            <h1>Let&apos;s get you started</h1>
            <p className="muted">A few details and you&apos;re ready to go.</p>

            {apiError && (
              <div className="alert alert-error" role="alert">
                {apiError}
              </div>
            )}

            <form onSubmit={handleSubmit} noValidate>
              <div className="form-group">
                <label htmlFor="name">Full name</label>
                <input
                  id="name"
                  type="text"
                  autoComplete="name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Alice Johnson"
                  disabled={isLoading}
                  aria-invalid={Boolean(fieldErrors.name)}
                />
                {fieldErrors.name && <p className="field-error">{fieldErrors.name}</p>}
              </div>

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
                  aria-invalid={Boolean(fieldErrors.email)}
                />
                {fieldErrors.email && (
                  <p className="field-error">{fieldErrors.email}</p>
                )}
              </div>

              <div className="form-group">
                <label htmlFor="password">Password</label>
                <div className="password-input-wrap">
                  <input
                    id="password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="new-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="At least 8 characters"
                    disabled={isLoading}
                    aria-invalid={Boolean(fieldErrors.password)}
                    aria-describedby="password-hint"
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
                <p id="password-hint" className="field-hint">
                  Use 8+ characters with uppercase, lowercase, and a number.
                </p>
                {fieldErrors.password && (
                  <p className="field-error" role="alert">
                    {fieldErrors.password}
                  </p>
                )}
              </div>

              <button
                type="submit"
                className="btn btn-primary full-width"
                disabled={isLoading}
              >
                {isLoading ? 'Creating account...' : 'Create account'}
              </button>
            </form>

            <p className="auth-footer">
              Already have an account? <Link href="/login">Sign in</Link>
            </p>
          </div>
        </div>
      </section>
    </main>
  );
}
