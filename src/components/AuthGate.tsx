import { useState, type FormEvent } from 'react';
import { loginWithPassword, registerAccount, type AuthUser } from '../api/client';
import { PixelHeartIcon } from './PixelIcons';

interface AuthGateProps {
  hasUsers: boolean;
  onAuthenticated: (user: AuthUser) => void;
}

export function AuthGate({ hasUsers, onAuthenticated }: AuthGateProps) {
  const [mode, setMode] = useState<'login' | 'register'>(hasUsers ? 'login' : 'register');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);

    const cleanUser = username.trim();
    if (!cleanUser) {
      setError('Please enter your username.');
      return;
    }
    if (!password) {
      setError('Please enter your password.');
      return;
    }
    if (mode === 'register') {
      if (password.length < 12) {
        setError('Use a strong password with at least 12 characters.');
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
          ? await registerAccount(cleanUser, password)
          : await loginWithPassword(cleanUser, password);
      setPassword('');
      setConfirmPassword('');
      onAuthenticated(user);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Authentication failed.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="onboarding-shell">
      <section className="onboarding-card" aria-label="Futura account sign in">
        <div className="onboarding-banner" data-theme="sunset-beach" style={{ paddingBottom: 20 }}>
          <div className="onboarding-banner-top">
            <span className="brand-eyebrow">
              <PixelHeartIcon size={13} />
              FUTURA · PRIVATE CLOUD SYNC
            </span>
          </div>
          <h1 className="onboarding-title">
            {mode === 'login' ? 'Sign in to Futura' : 'Create your Futura account'}
          </h1>
          <p className="onboarding-lead">
            {mode === 'login'
              ? 'Access your synced wedding plan, checklist, budget, and guest list.'
              : 'Set up your account with a strong password (12+ characters) to save your plan securely.'}
          </p>
        </div>

        <form className="onboarding-body" onSubmit={handleSubmit}>
          <div className="segmented-tabs" role="tablist" aria-label="Authentication mode">
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'login'}
              className={`segmented-tab ${mode === 'login' ? 'active' : ''}`}
              onClick={() => {
                setMode('login');
                setError(null);
              }}
            >
              Sign In
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'register'}
              className={`segmented-tab ${mode === 'register' ? 'active' : ''}`}
              onClick={() => {
                setMode('register');
                setError(null);
              }}
            >
              Create Account
            </button>
          </div>

          <label className="field">
            <span className="field-label">Username</span>
            <input
              className="field-input"
              type="text"
              autoComplete="username"
              maxLength={32}
              placeholder="e.g. alfaliene"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
            />
          </label>

          <label className="field">
            <span className="field-label">Password</span>
            <input
              className="field-input"
              type="password"
              autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
              maxLength={128}
              placeholder={mode === 'register' ? 'Minimum 12 characters' : 'Enter password'}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </label>

          {mode === 'register' && (
            <label className="field">
              <span className="field-label">Confirm Password</span>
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

          <button type="submit" className="btn-primary" disabled={submitting}>
            {submitting
              ? 'Please wait...'
              : mode === 'login'
                ? 'Sign In'
                : 'Create Account'}
          </button>
        </form>
      </section>
    </main>
  );
}
