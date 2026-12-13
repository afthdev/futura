import { useState, type FormEvent } from 'react';
import { loginWithPassword, type AuthUser } from '../api/client';
import { Modal } from './Modal';

interface AuthGateProps {
  open: boolean;
  authUser: AuthUser | null;
  onClose: () => void;
  onAuthenticated: (user: AuthUser) => void;
}

export function AuthGate({ open, authUser, onClose, onAuthenticated }: AuthGateProps) {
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
      setError(err instanceof Error ? err.message : 'Login failed. Please try again.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Modal
      open={open}
      title="Log in"
      subtitle={
        authUser
          ? `Signed in as ${authUser.username}. Manage your account in Settings.`
          : 'Sign in to sync your wedding plan to the Futura backend.'
      }
      onClose={onClose}
    >
      <form className="field-grid" onSubmit={handleSubmit}>
        <label className="field">
          <span className="field-label">Username</span>
          <input
            className="field-input"
            type="text"
            autoComplete="username"
            autoCapitalize="off"
            autoCorrect="off"
            spellCheck={false}
            maxLength={32}
            placeholder="Enter username"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            autoFocus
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
          {submitting ? 'Signing in...' : 'Log in'}
        </button>

        <p className="field-hint" style={{ margin: 0 }}>
          Accounts are configured on the Futura backend. Your local plan syncs automatically once
          signed in.
        </p>
      </form>
    </Modal>
  );
}
