import { useEffect, useState, type FormEvent } from 'react';
import { THEMES, getUiPaletteForTheme } from './data/themes';
import { CafeBackdrop } from './os';

export type AuthMode = 'login' | 'register';

export interface AuthSession {
  name?: string;
  email: string;
  themeId: string;
  cupsBrewed?: number;
}

export interface AuthSubmitPayload {
  mode: AuthMode;
  name?: string;
  email: string;
  password: string;
  themeId: string;
}

export interface AuthScreenProps {
  initialThemeId?: string;
  externalError?: string | null;
  externalNotice?: string | null;
  isSubmitting?: boolean;
  supabaseConnected?: boolean;
  onClearMessages?: () => void;
  onThemeChange?: (themeId: string) => void;
  onSuccess?: (session: AuthSession) => void;
  onSubmitAuth?: (payload: AuthSubmitPayload) => void | Promise<void>;
}

export function AuthScreen({
  initialThemeId = 'theme1',
  externalError = null,
  externalNotice = null,
  isSubmitting = false,
  supabaseConnected = false,
  onClearMessages,
  onThemeChange,
  onSuccess,
  onSubmitAuth,
}: AuthScreenProps) {
  const [localThemeId, setLocalThemeId] = useState<string>(initialThemeId);
  const [mode, setMode] = useState<AuthMode>('login');
  const [name, setName] = useState<string>('');
  const [email, setEmail] = useState<string>('');
  const [password, setPassword] = useState<string>('');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const themeId = onThemeChange ? initialThemeId : localThemeId;
  const uiPalette = getUiPaletteForTheme(themeId);

  useEffect(() => {
    document.documentElement.dataset.theme = uiPalette;
    document.documentElement.dataset.themeId = themeId;
  }, [themeId, uiPalette]);

  const displayedError = errorMessage || externalError;

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setErrorMessage(null);
    onClearMessages?.();

    const normalizedEmail = email.trim().toLowerCase();
    const trimmedName = name.trim();

    if (mode === 'register' && trimmedName.length < 2) {
      setErrorMessage('Name must be at least 2 characters.');
      return;
    }

    if (!normalizedEmail) {
      setErrorMessage('Email is required.');
      return;
    }

    if (password.length < 8) {
      setErrorMessage('Password must be at least 8 characters.');
      return;
    }

    const payload: AuthSubmitPayload = {
      mode,
      name: mode === 'register' ? trimmedName : undefined,
      email: normalizedEmail,
      password,
      themeId,
    };

    if (onSubmitAuth) {
      await onSubmitAuth(payload);
      setPassword('');
      return;
    }

    onSuccess?.({
      name: payload.name,
      email: payload.email,
      themeId: payload.themeId,
    });
    setPassword('');
  };

  return (
    <main
      data-theme={uiPalette}
      className="cafe-pixel-wallpaper relative min-h-screen flex items-center justify-center p-4 overflow-hidden"
    >
      <CafeBackdrop themeId={themeId} showCafeScene showAmbience />

      <section className="retro-window-frame relative z-10 w-full max-w-md overflow-hidden">
        {/* Titlebar Cafe OS */}
        <header
          className="flex items-center justify-between gap-2 px-3 py-2 border-b-2"
          style={{
            backgroundColor: 'var(--cafe-titlebar-active)',
            color: 'var(--cafe-titlebar-active-text)',
            borderColor: 'var(--cafe-border)',
          }}
        >
          <span className="font-pixel text-xs tracking-wider uppercase truncate">
            Kopintar OS — {mode === 'login' ? 'Login' : 'Register'}
          </span>

          <select
            aria-label="Select theme"
            value={themeId}
            onChange={(e) => {
              const nextThemeId = e.target.value;
              setLocalThemeId(nextThemeId);
              onThemeChange?.(nextThemeId);
            }}
            className="retro-btn px-2 py-0.5 text-xs font-mono shrink-0"
            style={{
              backgroundColor: 'var(--cafe-surface)',
              color: 'var(--cafe-ink)',
            }}
          >
            {THEMES.map((theme) => (
              <option key={theme.id} value={theme.id}>
                {theme.label}
              </option>
            ))}
          </select>
        </header>

        <div className="p-5 space-y-4">
          {/* Switch Login / Register */}
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              disabled={isSubmitting}
              onClick={() => {
                setMode('login');
                setErrorMessage(null);
                onClearMessages?.();
                setPassword('');
              }}
              className="retro-btn py-2 font-pixel text-xs uppercase cursor-pointer disabled:opacity-60"
              style={{
                backgroundColor:
                  mode === 'login'
                    ? 'var(--cafe-matcha)'
                    : 'var(--cafe-surface-muted)',
                color: mode === 'login' ? '#FFFDF8' : 'var(--cafe-ink)',
              }}
            >
              Login
            </button>

            <button
              type="button"
              disabled={isSubmitting}
              onClick={() => {
                setMode('register');
                setErrorMessage(null);
                onClearMessages?.();
                setPassword('');
              }}
              className="retro-btn py-2 font-pixel text-xs uppercase cursor-pointer disabled:opacity-60"
              style={{
                backgroundColor:
                  mode === 'register'
                    ? 'var(--cafe-matcha)'
                    : 'var(--cafe-surface-muted)',
                color: mode === 'register' ? '#FFFDF8' : 'var(--cafe-ink)',
              }}
            >
              Register
            </button>
          </div>

          {displayedError && (
            <div
              role="alert"
              className="retro-card px-3 py-2 text-xs font-mono"
              style={{
                backgroundColor: 'var(--cafe-rose-tint)',
                color: 'var(--cafe-rose)',
              }}
            >
              {displayedError}
            </div>
          )}

          {externalNotice && !displayedError && (
            <div
              role="status"
              className="retro-card px-3 py-2 text-xs font-mono"
              style={{
                backgroundColor: 'var(--cafe-matcha-tint)',
                color: 'var(--cafe-matcha)',
              }}
            >
              {externalNotice}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-3" noValidate>
            {mode === 'register' && (
              <label className="block space-y-1">
                <span className="text-xs font-pixel uppercase">Name</span>
                <input
                  type="text"
                  required
                  disabled={isSubmitting}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Your name"
                  className="retro-card w-full px-3 py-2 text-sm outline-none disabled:opacity-60"
                  style={{ color: 'var(--cafe-ink)' }}
                />
              </label>
            )}

            <label className="block space-y-1">
              <span className="text-xs font-pixel uppercase">Email</span>
              <input
                type="email"
                required
                disabled={isSubmitting}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@kopintar.app"
                className="retro-card w-full px-3 py-2 text-sm outline-none disabled:opacity-60"
                style={{ color: 'var(--cafe-ink)' }}
              />
            </label>

            <label className="block space-y-1">
              <span className="text-xs font-pixel uppercase">Password</span>
              <input
                type="password"
                required
                minLength={8}
                disabled={isSubmitting}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="At least 8 characters"
                className="retro-card w-full px-3 py-2 text-sm outline-none disabled:opacity-60"
                style={{ color: 'var(--cafe-ink)' }}
              />
            </label>

            <button
              type="submit"
              disabled={isSubmitting}
              className="retro-btn w-full py-2.5 font-pixel text-xs uppercase cursor-pointer disabled:opacity-60"
              style={{
                backgroundColor: 'var(--cafe-terracotta)',
                color: '#FFFDF8',
              }}
            >
              {isSubmitting
                ? mode === 'login'
                  ? 'Signing In...'
                  : 'Creating Account...'
                : mode === 'login'
                ? 'Enter Kopintar'
                : 'Create Account'}
            </button>
          </form>

          <p
            className="text-[11px] font-mono text-center pt-1"
            style={{ color: 'var(--cafe-ink-muted)' }}
          >
            {supabaseConnected
              ? 'Auth: Supabase Connected'
              : 'Auth: Local Fallback (add Supabase keys in frontend/.env.local)'}
          </p>
        </div>
      </section>
    </main>
  );
}
