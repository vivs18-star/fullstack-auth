'use client';

import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { FormEvent, Suspense, useEffect, useRef, useState } from 'react';
import { useAuthStore } from '@/store/auth-store';

function VerifyEmailContent() {
  const searchParams = useSearchParams();
  const tokenFromUrl = searchParams.get('token') ?? '';

  const verifyEmail = useAuthStore((s) => s.verifyEmail);
  const isLoading = useAuthStore((s) => s.isLoading);
  const apiError = useAuthStore((s) => s.error);
  const clearError = useAuthStore((s) => s.clearError);

  const [manualToken, setManualToken] = useState('');
  const [verified, setVerified] = useState(false);
  const [validationError, setValidationError] = useState<string | null>(null);
  const autoTriggered = useRef(false);

  useEffect(() => {
    clearError();
  }, [clearError]);

  useEffect(() => {
    if (tokenFromUrl && !autoTriggered.current) {
      autoTriggered.current = true;
      void verifyEmail(tokenFromUrl).then((ok) => {
        if (ok) {
          setVerified(true);
        }
      });
    }
  }, [tokenFromUrl, verifyEmail]);

  const handleManualVerify = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setValidationError(null);
    if (!manualToken.trim()) {
      setValidationError('Please enter your verification token');
      return;
    }
    const ok = await verifyEmail(manualToken.trim());
    if (ok) {
      setVerified(true);
    }
  };

  const errorMessage = validationError ?? apiError;

  return (
    <main className="center-screen">
      <div className="card auth-card">
        <div className="brand-pill">Email Verification</div>
        <h1>Verify Your Email</h1>

        {isLoading && (
          <div style={{ textAlign: 'center', padding: '1.5rem 0' }}>
            <div className="spinner-dark" />
            <p className="muted">Verifying your email address...</p>
          </div>
        )}

        {verified && !isLoading && (
          <div>
            <div className="alert alert-success">
              Your email has been verified! Full account access is now unlocked.
            </div>
            <div
              style={{
                display: 'flex',
                gap: '0.75rem',
                marginTop: '1.25rem',
                flexWrap: 'wrap',
              }}
            >
              <Link href="/dashboard" className="btn btn-primary">
                Go to Dashboard
              </Link>
              <Link href="/login" className="btn btn-secondary">
                Sign In
              </Link>
            </div>
          </div>
        )}

        {!verified && !isLoading && (
          <div>
            <p className="muted">
              Open the verification link logged on the server or paste the token
              below.
            </p>

            {errorMessage && (
              <div className="alert alert-error" role="alert">
                {errorMessage}
              </div>
            )}

            <form onSubmit={handleManualVerify} noValidate>
              <div className="form-group">
                <label htmlFor="token">Verification Token</label>
                <input
                  id="token"
                  type="text"
                  value={manualToken}
                  onChange={(e) => setManualToken(e.target.value)}
                  placeholder="Paste verification token"
                />
              </div>
              <button type="submit" className="btn btn-primary full-width">
                Verify Email
              </button>
            </form>

            <p className="muted" style={{ marginTop: '1.25rem', textAlign: 'center' }}>
              <Link href="/login">Back to Sign In</Link>
            </p>
          </div>
        )}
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
            <p className="muted">Loading verification...</p>
          </div>
        </main>
      }
    >
      <VerifyEmailContent />
    </Suspense>
  );
}
