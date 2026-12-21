import { useEffect, useState, type FormEvent } from 'react';
import { getThemeOption, getUiPaletteForTheme } from './data/themes';
import { useSoundEffect } from './hooks';
import { CafeBackdrop } from './os';
import { ThemeWindow } from './screens/lobby';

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
  onClearMessages,
  onThemeChange,
  onSuccess,
  onSubmitAuth,
}: AuthScreenProps) {
  const [localThemeId, setLocalThemeId] = useState<string>(initialThemeId);
  const [themePickerOpen, setThemePickerOpen] = useState<boolean>(false);
  const [mode, setMode] = useState<AuthMode>('login');
  const [name, setName] = useState<string>('');
  const [email, setEmail] = useState<string>('');
  const [password, setPassword] = useState<string>('');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const { play: playSound } = useSoundEffect();

  const themeId = onThemeChange ? initialThemeId : localThemeId;
  const activeTheme = getThemeOption(themeId);
  const uiPalette = getUiPaletteForTheme(themeId);

  useEffect(() => {
    document.documentElement.dataset.theme = uiPalette;
    document.documentElement.dataset.themeId = themeId;
  }, [themeId, uiPalette]);

  const displayedError = errorMessage || externalError;

  const handleSelectTheme = (nextThemeId: string) => {
    setLocalThemeId(nextThemeId);
    onThemeChange?.(nextThemeId);
  };

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setErrorMessage(null);
    onClearMessages?.();

    const normalizedEmail = email.trim().toLowerCase();
    const trimmedName = name.trim();

    if (mode === 'register' && trimmedName.length < 2) {
      playSound('retro_button_normal', { volume: 0.35 });
      setErrorMessage('Name must be at least 2 characters.');
      return;
    }

    if (!normalizedEmail) {
      playSound('retro_button_normal', { volume: 0.35 });
      setErrorMessage('Email is required.');
      return;
    }

    if (password.length < 8) {
      playSound('retro_button_normal', { volume: 0.35 });
      setErrorMessage('Password must be at least 8 characters.');
      return;
    }

    playSound('confirm', { volume: 0.45 });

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
      className="cafe-pixel-wallpaper font-sans relative min-h-screen flex items-center justify-center p-4 overflow-hidden"
    >
      <CafeBackdrop themeId={themeId} showCafeScene showAmbience />

      <section className="retro-window-frame relative z-10 w-full max-w-md overflow-hidden">
        {/* Titlebar */}
        <header
          className="flex items-center justify-between gap-3 px-4 py-2.5 border-b-2"
          style={{
            backgroundColor: 'var(--cafe-titlebar-active)',
            color: 'var(--cafe-titlebar-active-text)',
            borderColor: 'var(--cafe-border)',
          }}
        >
          <span
            className="text-xs font-bold uppercase tracking-wider truncate"
            style={{ fontFamily: 'var(--font-pixel)' }}
          >
            Kopintar
          </span>

          <button
            type="button"
            onClick={() => {
              playSound('click', { volume: 0.35 });
              setThemePickerOpen(true);
            }}
            title={`Theme: ${activeTheme.label} (click to view all theme GIFs)`}
            aria-label={`Choose theme, current theme ${activeTheme.label}`}
            className="retro-btn pl-1.5 pr-2.5 py-1 text-[10px] font-bold uppercase shrink-0 inline-flex items-center gap-2 cursor-pointer"
            style={{
              fontFamily: 'var(--font-pixel)',
              backgroundColor: 'var(--cafe-surface)',
              color: 'var(--cafe-ink)',
            }}
          >
            <img
              src={activeTheme.gif}
              alt={activeTheme.label}
              className="w-8 h-5 object-cover border shrink-0"
              style={{
                borderColor: 'var(--cafe-border)',
                imageRendering: 'pixelated',
              }}
            />
            <span>Theme</span>
          </button>
        </header>

        <div className="p-5 space-y-4">
          {/* Switch Login / Register */}
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              disabled={isSubmitting}
              onClick={() => {
                playSound('page', { volume: 0.35 });
                setMode('login');
                setErrorMessage(null);
                onClearMessages?.();
                setPassword('');
              }}
              className="retro-btn py-2 text-[10px] font-bold tracking-wide uppercase cursor-pointer disabled:opacity-60"
              style={{
                fontFamily: 'var(--font-pixel)',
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
                playSound('page', { volume: 0.35 });
                setMode('register');
                setErrorMessage(null);
                onClearMessages?.();
                setPassword('');
              }}
              className="retro-btn py-2 text-[10px] font-bold tracking-wide uppercase cursor-pointer disabled:opacity-60"
              style={{
                fontFamily: 'var(--font-pixel)',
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
              className="retro-card px-3 py-2 text-xs font-sans font-medium"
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
              className="retro-card px-3 py-2 text-xs font-sans font-medium"
              style={{
                backgroundColor: 'var(--cafe-matcha-tint)',
                color: 'var(--cafe-matcha)',
              }}
            >
              {externalNotice}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-3.5" noValidate>
            {mode === 'register' && (
              <label className="block space-y-1">
                <span
                  className="block text-[10px] font-bold uppercase"
                  style={{ fontFamily: 'var(--font-pixel)' }}
                >
                  Name
                </span>
                <input
                  type="text"
                  required
                  disabled={isSubmitting}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Your name"
                  className="retro-card w-full px-3 py-2 text-sm font-sans outline-none disabled:opacity-60"
                  style={{ color: 'var(--cafe-ink)' }}
                />
              </label>
            )}

            <label className="block space-y-1">
              <span
                className="block text-[10px] font-bold uppercase"
                style={{ fontFamily: 'var(--font-pixel)' }}
              >
                Email
              </span>
              <input
                type="email"
                required
                disabled={isSubmitting}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@kopintar.app"
                className="retro-card w-full px-3 py-2 text-sm font-sans outline-none disabled:opacity-60"
                style={{ color: 'var(--cafe-ink)' }}
              />
            </label>

            <label className="block space-y-1">
              <span
                className="block text-[10px] font-bold uppercase"
                style={{ fontFamily: 'var(--font-pixel)' }}
              >
                Password
              </span>
              <input
                type="password"
                required
                minLength={8}
                disabled={isSubmitting}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="At least 8 characters"
                className="retro-card w-full px-3 py-2 text-sm font-sans outline-none disabled:opacity-60"
                style={{ color: 'var(--cafe-ink)' }}
              />
            </label>

            <button
              type="submit"
              disabled={isSubmitting}
              className="retro-btn w-full py-2.5 text-[11px] font-bold uppercase tracking-wide cursor-pointer disabled:opacity-60"
              style={{
                fontFamily: 'var(--font-pixel)',
                backgroundColor: 'var(--cafe-terracotta)',
                color: '#FFFDF8',
              }}
            >
              {isSubmitting
                ? mode === 'login'
                  ? 'Signing In...'
                  : 'Creating Account...'
                : mode === 'login'
                ? 'Sign In'
                : 'Create Account'}
            </button>
          </form>
        </div>
      </section>

      <ThemeWindow
        isOpen={themePickerOpen}
        isMinimized={false}
        isActive
        zIndex={30}
        canMinimize={false}
        initialOffset={{ x: 24, y: 12 }}
        selectedThemeId={themeId}
        onSelectTheme={handleSelectTheme}
        onFocus={() => {}}
        onMinimize={() => {}}
        onClose={() => setThemePickerOpen(false)}
      />
    </main>
  );
}
