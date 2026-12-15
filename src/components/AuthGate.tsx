import { useEffect, useState, type FormEvent } from 'react';
import {
  fetchAuthCapabilities,
  loginWithEmail,
  registerWithEmail,
  startGoogleAuth,
  type AuthUser,
} from '../api/client';
import { maskEmail } from '../utils/formatters';
import { Modal } from './Modal';

type AuthMode = 'login' | 'register';

interface AuthGateProps {
  open: boolean;
  authUser: AuthUser | null;
  onClose: () => void;
  onAuthenticated: (user: AuthUser) => void;
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function GoogleMark() {
  return (
    <svg width="16" height="16" viewBox="0 0 18 18" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M17.64 9.2c0-.64-.06-1.25-.16-1.84H9v3.48h4.84a4.14 4.14 0 0 1-1.8 2.72v2.26h2.92c1.7-1.57 2.68-3.88 2.68-6.62Z"
      />
      <path
        fill="#34A853"
        d="M9 18c2.43 0 4.47-.8 5.96-2.18l-2.92-2.26c-.8.54-1.84.86-3.04.86-2.34 0-4.32-1.58-5.03-3.7H.96v2.33A9 9 0 0 0 9 18Z"
      />
      <path
        fill="#FBBC05"
        d="M3.97 10.72a5.4 5.4 0 0 1 0-3.44V4.95H.96a9 9 0 0 0 0 8.1l3.01-2.33Z"
      />
      <path
        fill="#EA4335"
        d="M9 3.58c1.32 0 2.5.45 3.44 1.35l2.58-2.58C13.46.89 11.43 0 9 0A9 9 0 0 0 .96 4.95l3.01 2.33C4.68 5.16 6.66 3.58 9 3.58Z"
      />
    </svg>
  );
}

export function AuthGate({ open, authUser, onClose, onAuthenticated }: AuthGateProps) {
  const [mode, setMode] = useState<AuthMode>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [googleEnabled, setGoogleEnabled] = useState<boolean | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [googleSubmitting, setGoogleSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    let active = true;
    fetchAuthCapabilities().then((caps) => {
      if (active) setGoogleEnabled(caps.googleEnabled);
    });
    return () => {
      active = false;
    };
  }, [open]);

  function switchMode(next: AuthMode) {
    setMode(next);
    setError(null);
    setPassword('');
    setConfirmPassword('');
  }

  async function handleGoogleClick() {
    setError(null);
    setGoogleSubmitting(true);
    try {
      await startGoogleAuth('/');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Google sign-in failed. Please try again.');
      setGoogleSubmitting(false);
    }
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);

    const cleanEmail = email.trim().toLowerCase();
    const cleanName = name.trim();

    if (mode === 'register' && !cleanName) {
      setError('Please enter your name.');
      return;
    }
    if (!cleanEmail || !EMAIL_RE.test(cleanEmail)) {
      setError('Please enter a valid email address.');
      return;
    }
    if (!password) {
      setError('Please enter your password.');
      return;
    }
    if (mode === 'register') {
      if (password.length < 8) {
        setError('Password must be at least 8 characters long.');
        return;
      }
      if (password.length > 128) {
        setError('Password must be 128 characters or fewer.');
        return;
      }
      if (password !== confirmPassword) {
        setError('Passwords do not match.');
        return;
      }
    }

    setSubmitting(true);
    try {
      const user =
        mode === 'register'
          ? await registerWithEmail({ name: cleanName, email: cleanEmail, password })
          : await loginWithEmail(cleanEmail, password);
      setPassword('');
      setConfirmPassword('');
      onAuthenticated(user);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : mode === 'register'
            ? 'Registration failed. Please try again.'
            : 'Sign in failed. Please try again.'
      );
    } finally {
      setSubmitting(false);
    }
  }

  const busy = submitting || googleSubmitting;

  return (
    <Modal
      open={open}
      title={mode === 'register' ? 'Create account' : 'Log in'}
      subtitle={
        authUser
          ? `Signed in as ${authUser.name} (${maskEmail(authUser.email)}). Manage your account in Settings.`
          : mode === 'register'
            ? 'Create a Futura account to sync your wedding plan across devices.'
            : 'Sign in to sync your wedding plan to your Futura account.'
      }
      onClose={onClose}
    >
      <div className="field-grid">
        <div className="segmented-tabs" role="tablist" aria-label="Authentication mode">
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'login'}
            className={`segmented-tab ${mode === 'login' ? 'active' : ''}`}
            onClick={() => switchMode('login')}
            disabled={busy}
          >
            Log in
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'register'}
            className={`segmented-tab ${mode === 'register' ? 'active' : ''}`}
            onClick={() => switchMode('register')}
            disabled={busy}
          >
            Create account
          </button>
        </div>

        <button
          type="button"
          className="btn-secondary btn-google"
          onClick={handleGoogleClick}
          disabled={busy || googleEnabled === false}
          title={
            googleEnabled === false
              ? 'Configure GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET on the backend to enable Google sign-in.'
              : 'Continue with Google'
          }
        >
          <GoogleMark />
          <span>{googleSubmitting ? 'Redirecting to Google...' : 'Continue with Google'}</span>
        </button>

        {googleEnabled === false && (
          <p className="field-hint" style={{ margin: 0 }}>
            Google sign-in is not configured on this server yet.
          </p>
        )}

        <div className="auth-divider" aria-hidden="true">
          <span>or with email</span>
        </div>

        <form className="field-grid" onSubmit={handleSubmit} noValidate>
          {mode === 'register' && (
            <label className="field">
              <span className="field-label">Your name</span>
              <input
                className="field-input"
                type="text"
                autoComplete="name"
                maxLength={64}
                placeholder="e.g. Iqie & Ica"
                value={name}
                onChange={(e) => setName(e.target.value)}
                autoFocus
              />
            </label>
          )}

          <label className="field">
            <span className="field-label">Email</span>
            <input
              className="field-input"
              type="email"
              autoComplete="email"
              autoCapitalize="off"
              autoCorrect="off"
              spellCheck={false}
              maxLength={120}
              placeholder="you@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              autoFocus={mode === 'login'}
            />
          </label>

          <div className="field">
            <label className="field" htmlFor="auth-password-input">
              <span className="field-label">Password</span>
              <input
                id="auth-password-input"
                className="field-input"
                type="password"
                autoComplete={mode === 'register' ? 'new-password' : 'current-password'}
                maxLength={128}
                placeholder={mode === 'register' ? 'At least 8 characters' : 'Enter password'}
                aria-describedby={mode === 'register' ? 'register-password-hint' : undefined}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </label>
            {mode === 'register' && (
              <span id="register-password-hint" className="field-hint">
                Use at least 8 characters (12+ recommended).
              </span>
            )}
          </div>

          {mode === 'register' && (
            <label className="field">
              <span className="field-label">Confirm password</span>
              <input
                className="field-input"
                type="password"
                autoComplete="new-password"
                maxLength={128}
                placeholder="Re-enter password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
              />
            </label>
          )}

          {error && (
            <p className="field-error" role="alert">
              {error}
            </p>
          )}

          <button type="submit" className="btn-primary" disabled={busy}>
            {submitting
              ? mode === 'register'
                ? 'Creating account...'
                : 'Signing in...'
              : mode === 'register'
                ? 'Create account'
                : 'Log in'}
          </button>

          <p className="field-hint" style={{ margin: 0 }}>
            Your wedding plan stays private to your account and syncs automatically once signed in.
          </p>
        </form>
      </div>
    </Modal>
  );
}
