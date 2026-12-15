import { useEffect, useState, type FormEvent } from 'react';
import {
  fetchAuthCapabilities,
  loginWithEmail,
  registerWithEmail,
  startGoogleAuth,
  type AuthUser,
} from '../api/client';
import { useI18n } from '../i18n/I18nContext';
import { maskEmail } from '../utils/formatters';
import { Modal } from './Modal';

type AuthMode = 'login' | 'register';

interface AuthGateProps {
  open: boolean;
  authUser: AuthUser | null;
  reloginRequired?: boolean;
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

export function AuthGate({
  open,
  authUser,
  reloginRequired = false,
  onClose,
  onAuthenticated,
}: AuthGateProps) {
  const { L } = useI18n();
  const [mode, setMode] = useState<AuthMode>('login');

  useEffect(() => {
    if (open && reloginRequired) {
      setMode('login');
      setError(null);
    }
  }, [open, reloginRequired]);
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
      setError(
        err instanceof Error
          ? err.message
          : L('Google sign-in failed. Please try again.', 'Masuk dengan Google gagal. Silakan coba lagi.')
      );
      setGoogleSubmitting(false);
    }
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);

    const cleanEmail = email.trim().toLowerCase();
    const cleanName = name.trim();

    if (mode === 'register' && !cleanName) {
      setError(L('Please enter your name.', 'Masukkan nama kalian.'));
      return;
    }
    if (!cleanEmail || !EMAIL_RE.test(cleanEmail)) {
      setError(L('Please enter a valid email address.', 'Masukkan alamat email yang valid.'));
      return;
    }
    if (!password) {
      setError(L('Please enter your password.', 'Masukkan kata sandi kalian.'));
      return;
    }
    if (mode === 'register') {
      if (password.length < 8) {
        setError(L('Password must be at least 8 characters long.', 'Kata sandi minimal 8 karakter.'));
        return;
      }
      if (password.length > 128) {
        setError(L('Password must be 128 characters or fewer.', 'Kata sandi maksimal 128 karakter.'));
        return;
      }
      if (password !== confirmPassword) {
        setError(L('Passwords do not match.', 'Konfirmasi kata sandi tidak cocok.'));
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
            ? L('Registration failed. Please try again.', 'Pendaftaran gagal. Silakan coba lagi.')
            : L('Sign in failed. Please try again.', 'Gagal masuk. Silakan coba lagi.')
      );
    } finally {
      setSubmitting(false);
    }
  }

  const busy = submitting || googleSubmitting;

  return (
    <Modal
      open={open}
      title={mode === 'register' ? L('Create account', 'Buat akun') : L('Log in', 'Masuk')}
      subtitle={
        authUser
          ? L(
              `Signed in as ${authUser.name} (${maskEmail(authUser.email)}). Manage your account in Settings.`,
              `Masuk sebagai ${authUser.name} (${maskEmail(authUser.email)}). Kelola akun di Pengaturan.`
            )
          : reloginRequired
            ? L(
                'Your session has ended. Please sign in again to access and sync your wedding plan.',
                'Sesi Anda telah berakhir. Silakan masuk kembali untuk mengakses dan menyinkronkan rencana pernikahan Anda.'
              )
            : mode === 'register'
              ? L(
                  'Create a Futura account to sync your wedding plan across devices.',
                  'Buat akun Futura untuk menyinkronkan rencana pernikahan di semua perangkat.'
                )
              : L(
                  'Sign in to sync your wedding plan to your Futura account.',
                  'Masuk untuk menyinkronkan rencana pernikahan ke akun Futura kalian.'
                )
      }
      onClose={onClose}
    >
      <div className="field-grid">
        <div
          className="segmented-tabs"
          role="tablist"
          aria-label={L('Authentication mode', 'Mode autentikasi')}
        >
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'login'}
            className={`segmented-tab ${mode === 'login' ? 'active' : ''}`}
            onClick={() => switchMode('login')}
            disabled={busy}
          >
            {L('Log in', 'Masuk')}
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'register'}
            className={`segmented-tab ${mode === 'register' ? 'active' : ''}`}
            onClick={() => switchMode('register')}
            disabled={busy}
          >
            {L('Create account', 'Buat akun')}
          </button>
        </div>

        <button
          type="button"
          className="btn-secondary btn-google"
          onClick={handleGoogleClick}
          disabled={busy || googleEnabled === false}
          title={
            googleEnabled === false
              ? L(
                  'Configure GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET on the backend to enable Google sign-in.',
                  'Konfigurasikan GOOGLE_CLIENT_ID dan GOOGLE_CLIENT_SECRET di backend untuk mengaktifkan login Google.'
                )
              : L('Continue with Google', 'Lanjutkan dengan Google')
          }
        >
          <GoogleMark />
          <span>
            {googleSubmitting
              ? L('Redirecting to Google...', 'Mengarahkan ke Google...')
              : L('Continue with Google', 'Lanjutkan dengan Google')}
          </span>
        </button>

        {googleEnabled === false && (
          <p className="field-hint" style={{ margin: 0 }}>
            {L(
              'Google sign-in is not configured on this server yet.',
              'Login Google belum dikonfigurasi di server ini.'
            )}
          </p>
        )}

        <div className="auth-divider" aria-hidden="true">
          <span>{L('or with email', 'atau dengan email')}</span>
        </div>

        <form className="field-grid" onSubmit={handleSubmit} noValidate>
          {mode === 'register' && (
            <label className="field">
              <span className="field-label">{L('Your name', 'Nama kalian')}</span>
              <input
                className="field-input"
                type="text"
                autoComplete="name"
                maxLength={64}
                placeholder={L('e.g. Iqie & Ica', 'cth. Iqie & Ica')}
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
              placeholder={L('you@example.com', 'kamu@contoh.com')}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              autoFocus={mode === 'login'}
            />
          </label>

          <div className="field">
            <label className="field" htmlFor="auth-password-input">
              <span className="field-label">{L('Password', 'Kata sandi')}</span>
              <input
                id="auth-password-input"
                className="field-input"
                type="password"
                autoComplete={mode === 'register' ? 'new-password' : 'current-password'}
                maxLength={128}
                placeholder={
                  mode === 'register'
                    ? L('At least 8 characters', 'Minimal 8 karakter')
                    : L('Enter password', 'Masukkan kata sandi')
                }
                aria-describedby={mode === 'register' ? 'register-password-hint' : undefined}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </label>
            {mode === 'register' && (
              <span id="register-password-hint" className="field-hint">
                {L(
                  'Use at least 8 characters (12+ recommended).',
                  'Gunakan minimal 8 karakter (disarankan 12+).'
                )}
              </span>
            )}
          </div>

          {mode === 'register' && (
            <label className="field">
              <span className="field-label">{L('Confirm password', 'Konfirmasi kata sandi')}</span>
              <input
                className="field-input"
                type="password"
                autoComplete="new-password"
                maxLength={128}
                placeholder={L('Re-enter password', 'Ketik ulang kata sandi')}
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
                ? L('Creating account...', 'Membuat akun...')
                : L('Signing in...', 'Sedang masuk...')
              : mode === 'register'
                ? L('Create account', 'Buat akun')
                : L('Log in', 'Masuk')}
          </button>

          <p className="field-hint" style={{ margin: 0 }}>
            {L(
              'Your wedding plan stays private to your account and syncs automatically once signed in.',
              'Rencana pernikahan kalian tetap privat dan tersinkron otomatis setelah masuk.'
            )}
          </p>
        </form>
      </div>
    </Modal>
  );
}
