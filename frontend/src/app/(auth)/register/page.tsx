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

  const checks = {
    minLength: password.length >= 8,
    uppercase: /[A-Z]/.test(password),
    lowercase: /[a-z]/.test(password),
    number: /\d/.test(password),
  };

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
        'Password must meet all requirements listed below';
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
      router.replace(
        `/verify-email?email=${encodeURIComponent(email.trim().toLowerCase())}`,
      );
    }
  };

  return (
    <main className="center-screen">
      <div className="card auth-card">
        <div className="brand-pill">New Account</div>
        <h1>Create Account</h1>
        <p className="muted">
          Register with your details, then enter the 6-digit OTP to verify your
          email.
        </p>

        {apiError && (
          <div className="alert alert-error" role="alert">
            {apiError}
          </div>
        )}

        <form onSubmit={handleSubmit} noValidate>
          <div className="form-group">
            <label htmlFor="name">Full Name</label>
            <input
              id="name"
              type="text"
              autoComplete="name"
              className={fieldErrors.name ? 'input-error' : ''}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Alice Johnson"
              disabled={isLoading}
            />
            {fieldErrors.name && <p className="field-error">{fieldErrors.name}</p>}
          </div>

          <div className="form-group">
            <label htmlFor="email">Email Address</label>
            <input
              id="email"
              type="email"
              autoComplete="email"
              className={fieldErrors.email ? 'input-error' : ''}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="alice@example.com"
              disabled={isLoading}
            />
            {fieldErrors.email && (
              <p className="field-error">{fieldErrors.email}</p>
            )}
          </div>

          <div className="form-group">
            <label htmlFor="password">Password</label>
            <div className="input-wrapper">
              <input
                id="password"
                type={showPassword ? 'text' : 'password'}
                className={`input-with-toggle ${
                  fieldErrors.password ? 'input-error' : ''
                }`}
                autoComplete="new-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Create a strong password"
                disabled={isLoading}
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
            {fieldErrors.password && (
              <p className="field-error">{fieldErrors.password}</p>
            )}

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

          <button
            type="submit"
            className="btn btn-primary full-width"
            disabled={isLoading}
          >
            {isLoading && <span className="spinner" />}
            {isLoading ? 'Creating account...' : 'Create Account'}
          </button>
        </form>

        <p className="muted" style={{ marginTop: '1.25rem', textAlign: 'center' }}>
          Already have an account? <Link href="/login">Sign In</Link>
        </p>
      </div>
    </main>
  );
}
