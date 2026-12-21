import { useEffect, useState, type FormEvent } from 'react';
import {
  THEMES,
  getUiPaletteForTheme,
} from './data/themes';
import { CafeBackdrop } from './os';

export type AuthMode = 'login' | 'register';

export interface AuthSession {
  name?: string;
  email: string;
  themeId: string;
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
  onThemeChange?: (themeId: string) => void;
  onSuccess?: (session: AuthSession) => void;
  onSubmitAuth?: (payload: AuthSubmitPayload) => void;
}

export function AuthScreen({
  initialThemeId = 'theme1',
  externalError = null,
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

  const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setErrorMessage(null);

    const normalizedEmail = email.trim().toLowerCase();
    const trimmedName = name.trim();

    if (mode === 'register' && trimmedName.length < 2) {
      setErrorMessage('Nama minimal 2 karakter.');
      return;
    }

    if (!normalizedEmail) {
      setErrorMessage('Email wajib diisi.');
      return;
    }

    if (password.length < 8) {
      setErrorMessage('Password minimal 8 karakter.');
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
      onSubmitAuth(payload);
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
            aria-label="Pilih tema"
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
              onClick={() => {
                setMode('login');
                setErrorMessage(null);
                setPassword('');
              }}
              className="retro-btn py-2 font-pixel text-xs uppercase cursor-pointer"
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
              onClick={() => {
                setMode('register');
                setErrorMessage(null);
                setPassword('');
              }}
              className="retro-btn py-2 font-pixel text-xs uppercase cursor-pointer"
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

          <form onSubmit={handleSubmit} className="space-y-3" noValidate>
            {mode === 'register' && (
              <label className="block space-y-1">
                <span className="text-xs font-pixel uppercase">Nama</span>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Nama kamu"
                  className="retro-card w-full px-3 py-2 text-sm outline-none"
                  style={{ color: 'var(--cafe-ink)' }}
                />
              </label>
            )}

            <label className="block space-y-1">
              <span className="text-xs font-pixel uppercase">Email</span>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="nama@kopintar.app"
                className="retro-card w-full px-3 py-2 text-sm outline-none"
                style={{ color: 'var(--cafe-ink)' }}
              />
            </label>

            <label className="block space-y-1">
              <span className="text-xs font-pixel uppercase">Password</span>
              <input
                type="password"
                required
                minLength={8}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Minimal 8 karakter"
                className="retro-card w-full px-3 py-2 text-sm outline-none"
                style={{ color: 'var(--cafe-ink)' }}
              />
            </label>

            <button
              type="submit"
              className="retro-btn w-full py-2.5 font-pixel text-xs uppercase cursor-pointer"
              style={{
                backgroundColor: 'var(--cafe-terracotta)',
                color: '#FFFDF8',
              }}
            >
              {mode === 'login' ? 'Masuk ke Kopintar' : 'Buat Akun'}
            </button>
          </form>
        </div>
      </section>
    </main>
  );
}