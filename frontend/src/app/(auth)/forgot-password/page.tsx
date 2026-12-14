'use client';

import Link from 'next/link';
import { FormEvent, useEffect, useState } from 'react';
import { useAuthStore } from '@/store/auth-store';

export default function ForgotPasswordPage() {
  const forgotPassword = useAuthStore((s) => s.forgotPassword);
  const isLoading = useAuthStore((s) => s.isLoading);
  const apiError = useAuthStore((s) => s.error);
  const clearError = useAuthStore((s) => s.clearError);

  const [email, setEmail] = useState('');
  const [validationError, setValidationError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  useEffect(() => {
    clearError();
  }, [clearError]);

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setValidationError(null);
    setSuccessMessage(null);

    const trimmedEmail = email.trim();
    if (!trimmedEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setValidationError('Please enter a valid email address');
      return;
    }

    const message = await forgotPassword(trimmedEmail);
    if (message) {
      setSuccessMessage(
        `${message} (Check the backend server console for the mocked reset link.)`,
      );
    }
  };

  const errorMessage = validationError ?? apiError;

  return (
    <main className="center-screen">
      <div className="card auth-card">
        <div className="brand-pill">Password Recovery</div>
        <h1>Forgot Password</h1>
        <p className="muted">
          Enter your account email and we will generate a password reset link.
        </p>

        {successMessage && (
          <div className="alert alert-success" role="status">
            {successMessage}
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

          <button
            type="submit"
            className="btn btn-primary full-width"
            disabled={isLoading}
          >
            {isLoading && <span className="spinner" />}
            {isLoading ? 'Sending link...' : 'Send Reset Link'}
          </button>
        </form>

        <p className="muted" style={{ marginTop: '1.25rem', textAlign: 'center' }}>
          Remembered your password? <Link href="/login">Back to Sign In</Link>
        </p>
      </div>
    </main>
  );
}
