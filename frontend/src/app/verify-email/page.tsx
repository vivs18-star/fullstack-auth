'use client';

import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { FormEvent, Suspense, useEffect, useState } from 'react';
import { useAuthStore } from '@/store/auth-store';

function VerifyEmailOtpContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const emailFromUrl = searchParams.get('email') ?? '';

  const verifyEmail = useAuthStore((s) => s.verifyEmail);
  const resendVerification = useAuthStore((s) => s.resendVerification);
  const isLoading = useAuthStore((s) => s.isLoading);
  const apiError = useAuthStore((s) => s.error);
  const clearError = useAuthStore((s) => s.clearError);

  const [email, setEmail] = useState(emailFromUrl);
  const [otp, setOtp] = useState('');
  const [validationError, setValidationError] = useState<string | null>(null);
  const [resendMessage, setResendMessage] = useState<string | null>(null);
  const [resending, setResending] = useState(false);

  useEffect(() => {
    clearError();
  }, [clearError]);

  useEffect(() => {
    if (emailFromUrl) {
      setEmail(emailFromUrl);
    }
  }, [emailFromUrl]);

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setValidationError(null);
    setResendMessage(null);

    const trimmedEmail = email.trim().toLowerCase();
    if (!trimmedEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setValidationError('Please enter a valid email address');
      return;
    }
    if (!/^\d{6}$/.test(otp.trim())) {
      setValidationError('Please enter the 6-digit verification OTP');
      return;
    }

    const ok = await verifyEmail(trimmedEmail, otp.trim());
    if (ok) {
      router.replace('/login?verified=1');
    }
  };

  const handleResendOtp = async () => {
    setValidationError(null);
    setResendMessage(null);

    const trimmedEmail = email.trim().toLowerCase();
    if (!trimmedEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setValidationError('Enter your email address first to resend the OTP');
      return;
    }

    setResending(true);
    const msg = await resendVerification(trimmedEmail);
    if (msg) {
      setResendMessage(msg);
    }
    setResending(false);
  };

  const errorMessage = validationError ?? apiError;

  return (
    <main className="center-screen">
      <div className="card auth-card">
        <div className="brand-pill">OTP Verification</div>
        <h1>Verify Your Email</h1>
        <p className="muted">
          Enter the 6-digit OTP logged in the backend server console to complete
          your registration.
        </p>

        {resendMessage && (
          <div className="alert alert-success" role="status">
            {resendMessage}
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
              disabled={isLoading || resending}
              required
            />
          </div>

          <div className="form-group">
            <label htmlFor="otp">6-Digit OTP</label>
            <input
              id="otp"
              type="text"
              inputMode="numeric"
              maxLength={6}
              value={otp}
              onChange={(e) => setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
              placeholder="Enter 6-digit code"
              disabled={isLoading || resending}
              style={{ letterSpacing: '0.25em', fontWeight: 700, textAlign: 'center' }}
              required
            />
          </div>

          <button
            type="submit"
            className="btn btn-primary full-width"
            disabled={isLoading || resending}
          >
            {isLoading && <span className="spinner" />}
            {isLoading ? 'Verifying OTP...' : 'Verify & Complete Registration'}
          </button>
        </form>

        <div style={{ marginTop: '1rem', textAlign: 'center' }}>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={handleResendOtp}
            disabled={isLoading || resending}
          >
            {resending ? 'Sending OTP...' : 'Resend OTP'}
          </button>
        </div>

        <p className="muted" style={{ marginTop: '1.1rem', textAlign: 'center' }}>
          <Link href="/login">Back to Sign In</Link>
        </p>
      </div>
    </main>
  );
}

export default function VerifyEmailPage() {
  return (
    <Suspense
      fallback={
        <main className="center-screen">
          <div className="card auth-card" style={{ textAlign: 'center' }}>
            <div className="spinner-dark" />
            <p className="muted">Loading OTP verification...</p>
          </div>
        </main>
      }
    >
      <VerifyEmailOtpContent />
    </Suspense>
  );
}
