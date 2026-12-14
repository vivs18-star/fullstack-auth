'use client';

import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { FormEvent, Suspense, useEffect, useState } from 'react';
import { useAuthStore } from '@/store/auth-store';

const PASSWORD_PATTERN = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).{8,}$/;

function ResetPasswordForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const tokenFromUrl = searchParams.get('token') ?? '';

  const resetPassword = useAuthStore((s) => s.resetPassword);
  const isLoading = useAuthStore((s) => s.isLoading);
  const apiError = useAuthStore((s) => s.error);
  const clearError = useAuthStore((s) => s.clearError);

  const [token, setToken] = useState(tokenFromUrl);
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [validationError, setValidationError] = useState<string | null>(null);

  useEffect(() => {
    clearError();
  }, [clearError]);

  useEffect(() => {
    if (tokenFromUrl) {
      setToken(tokenFromUrl);
    }
  }, [tokenFromUrl]);

  const checks = {
    minLength: newPassword.length >= 8,
    uppercase: /[A-Z]/.test(newPassword),
    lowercase: /[a-z]/.test(newPassword),
    number: /\d/.test(newPassword),
  };

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setValidationError(null);

    if (!token.trim()) {
      setValidationError('Reset token is missing. Please open the link from your email.');
      return;
    }
    if (!PASSWORD_PATTERN.test(newPassword)) {
      setValidationError('New password must meet all strength requirements.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setValidationError('Passwords do not match.');
      return;
    }

    const ok = await resetPassword(token.trim(), newPassword);
    if (ok) {
      router.replace('/login?reset=1');
    }
  };

  const errorMessage = validationError ?? apiError;

  return (
    <main className="center-screen">
      <div className="card auth-card">
        <div className="brand-pill">Password Reset</div>
        <h1>Set New Password</h1>
        <p className="muted">Choose a strong new password for your account.</p>

        {errorMessage && (
          <div className="alert alert-error" role="alert">
            {errorMessage}
          </div>
        )}

        <form onSubmit={handleSubmit} noValidate>
          {!tokenFromUrl && (
            <div className="form-group">
              <label htmlFor="token">Reset Token</label>
              <input
                id="token"
                type="text"
                value={token}
                onChange={(e) => setToken(e.target.value)}
                placeholder="Paste token from reset link"
                disabled={isLoading}
              />
            </div>
          )}

          <div className="form-group">
            <label htmlFor="newPassword">New Password</label>
            <div className="input-wrapper">
              <input
                id="newPassword"
                type={showPassword ? 'text' : 'password'}
                className="input-with-toggle"
                autoComplete="new-password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="Enter new password"
                disabled={isLoading}
              />
              <button
                type="button"
                className="toggle-password"
                onClick={() => setShowPassword((prev) => !prev)}
              >
                {showPassword ? 'Hide' : 'Show'}
              </button>
            </div>

            <div className="password-checklist">
              <span className={checks.minLength ? 'check-item valid' : 'check-item'}>
                {checks.minLength ? '✓' : '○'} 8+ characters
              </span>
              <span className={checks.uppercase ? 'check-item valid' : 'check-item'}>
                {checks.uppercase ? '✓' : '○'} Uppercase letter
              </span>
              <span className={checks.lowercase ? 'check-item valid' : 'check-item'}>
                {checks.lowercase ? '✓' : '○'} Lowercase letter
              </span>
              <span className={checks.number ? 'check-item valid' : 'check-item'}>
                {checks.number ? '✓' : '○'} Number (0-9)
              </span>
            </div>
          </div>

          <div className="form-group">
            <label htmlFor="confirmPassword">Confirm New Password</label>
            <input
              id="confirmPassword"
              type={showPassword ? 'text' : 'password'}
              autoComplete="new-password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="Re-enter new password"
              disabled={isLoading}
            />
          </div>

          <button
            type="submit"
            className="btn btn-primary full-width"
            disabled={isLoading}
          >
            {isLoading && <span className="spinner" />}
            {isLoading ? 'Updating password...' : 'Reset Password'}
          </button>
        </form>

        <p className="muted" style={{ marginTop: '1.25rem', textAlign: 'center' }}>
          <Link href="/login">Back to Sign In</Link>
        </p>
      </div>
    </main>
  );
}

export default function ResetPasswordPage() {
  return (
    <Suspense
      fallback={
        <main className="center-screen">
          <div className="card auth-card" style={{ textAlign: 'center' }}>
            <div className="spinner-dark" />
            <p className="muted">Loading password reset...</p>
          </div>
        </main>
      }
    >
      <ResetPasswordForm />
    </Suspense>
  );
}
