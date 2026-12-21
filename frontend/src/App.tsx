import { useEffect, useState } from 'react';
import { Home } from './pages/Home';
import {
  AuthScreen,
  type AuthSession,
  type AuthSubmitPayload,
} from './AuthScreen';
import { getUiPaletteForTheme } from './data/themes';
import {
  getCurrentSession,
  getSavedTheme,
  isSupabaseConfigured,
  restoreAuthSession,
  saveTheme,
  signOutAuth,
  submitAuth,
  subscribeAuthState,
  updateSessionCupsBrewed,
  updateSessionDisplayName,
  updateSessionTheme,
} from './services';

export default function App() {
  const [session, setSession] = useState<AuthSession | null>(() =>
    getCurrentSession()
  );
  const [checkingSession, setCheckingSession] = useState<boolean>(
    isSupabaseConfigured
  );
  const [themeId, setThemeId] = useState<string>(
    () => getCurrentSession()?.themeId || getSavedTheme('theme1')
  );
  const [authError, setAuthError] = useState<string | null>(null);
  const [authNotice, setAuthNotice] = useState<string | null>(null);
  const [authSubmitting, setAuthSubmitting] = useState<boolean>(false);

  useEffect(() => {
    saveTheme(themeId);
  }, [themeId]);

  useEffect(() => {
    if (!isSupabaseConfigured) return;

    let active = true;

    void restoreAuthSession()
      .then((restored) => {
        if (!active) return;
        setSession(restored);
        if (restored?.themeId) {
          setThemeId(restored.themeId);
        }
      })
      .finally(() => {
        if (active) {
          setCheckingSession(false);
        }
      });

    const unsubscribe = subscribeAuthState((nextSession) => {
      if (!active) return;
      setSession(nextSession);
      if (nextSession?.themeId) {
        setThemeId(nextSession.themeId);
      }
    });

    return () => {
      active = false;
      unsubscribe();
    };
  }, []);

  const handleChangeTheme = (nextThemeId: string) => {
    setThemeId(nextThemeId);
    if (session) {
      setSession((prev) => (prev ? { ...prev, themeId: nextThemeId } : prev));
      void updateSessionTheme(nextThemeId);
    } else {
      saveTheme(nextThemeId);
    }
  };

  const handleIncrementCupsBrewed = () => {
    setSession((prev) => {
      if (!prev) return prev;
      const nextCount = (prev.cupsBrewed ?? 0) + 1;
      void updateSessionCupsBrewed(nextCount);
      return { ...prev, cupsBrewed: nextCount };
    });
  };

  const handleUpdateDisplayName = (nextName: string) => {
    const trimmed = nextName.trim();
    if (!trimmed) return;
    setSession((prev) => (prev ? { ...prev, name: trimmed } : prev));
    void updateSessionDisplayName(trimmed);
  };

  const handleSubmitAuth = async (payload: AuthSubmitPayload) => {
    setAuthError(null);
    setAuthNotice(null);
    setAuthSubmitting(true);

    try {
      const result = await submitAuth(payload);

      if (!result.ok) {
        setAuthError(result.message);
        return;
      }

      if (result.needsEmailConfirmation) {
        setAuthNotice(result.message);
        return;
      }

      setThemeId(result.session.themeId);
      setSession(result.session);
    } finally {
      setAuthSubmitting(false);
    }
  };

  const handleLogout = () => {
    void signOutAuth();
    setAuthError(null);
    setAuthNotice(null);
    setSession(null);
  };

  if (checkingSession) {
    return (
      <main
        data-theme={getUiPaletteForTheme(themeId)}
        className="cafe-pixel-wallpaper min-h-screen flex items-center justify-center p-4"
      >
        <div className="retro-window-frame px-5 py-4 text-xs font-mono">
          Opening Kopintar Cafe...
        </div>
      </main>
    );
  }

  if (!session) {
    return (
      <AuthScreen
        initialThemeId={themeId}
        externalError={authError}
        externalNotice={authNotice}
        isSubmitting={authSubmitting}
        supabaseConnected={isSupabaseConfigured}
        onClearMessages={() => {
          setAuthError(null);
          setAuthNotice(null);
        }}
        onThemeChange={handleChangeTheme}
        onSubmitAuth={handleSubmitAuth}
        onSuccess={(nextSession) => {
          setAuthError(null);
          setAuthNotice(null);
          setThemeId(nextSession.themeId);
          setSession(nextSession);
        }}
      />
    );
  }

  return (
    <Home
      themeId={themeId}
      displayName={session.name || session.email.split('@')[0] || 'Regular Guest'}
      cupsBrewed={session.cupsBrewed ?? 0}
      supabaseConnected={isSupabaseConfigured}
      onChangeTheme={handleChangeTheme}
      onUpdateDisplayName={handleUpdateDisplayName}
      onIncrementCupsBrewed={handleIncrementCupsBrewed}
      onLogout={handleLogout}
    />
  );
}
