import { useState, type FormEvent } from 'react';
import { loginWithPassword, type AuthUser } from '../api/client';
import { PixelHeartIcon } from './PixelIcons';

interface AuthGateProps {
  onAuthenticated: (user: AuthUser) => void;
}

export function AuthGate({ onAuthenticated }: AuthGateProps) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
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

    setSubmitting(true);
    try {
      const user = await loginWithPassword(cleanUser, password);
      setPassword('');
      onAuthenticated(user);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Sign in failed.');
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
          <h1 className="onboarding-title">Sign in to Futura</h1>
          <p className="onboarding-lead">
            Access your synced wedding plan, checklist, budget, guest list, and honeymoon tracker.
          </p>
        </div>

        <form className="onboarding-body" onSubmit={handleSubmit}>
          <label className="field">
            <span className="field-label">Username</span>
            <input
              className="field-input"
              type="text"
              autoComplete="username"
              maxLength={32}
              placeholder="Enter username"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
            />
          </label>

          <label className="field">
            <span className="field-label">Password</span>
            <input
              className="field-input"
              type="password"
              autoComplete="current-password"
              maxLength={128}
              placeholder="Enter password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </label>

          {error && (
            <p className="field-error" role="alert">
              {error}
            </p>
          )}

          <button type="submit" className="btn-primary" disabled={submitting}>
            {submitting ? 'Signing in...' : 'Sign In'}
          </button>
        </form>
      </section>
    </main>
  );
}
