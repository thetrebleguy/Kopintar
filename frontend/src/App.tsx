import { useEffect, useState } from 'react';
import { Home } from './pages/Home';
import {
  AuthScreen,
  type AuthSession,
  type AuthSubmitPayload,
} from './AuthScreen';
import {
  clearSession,
  getCurrentSession,
  getSavedTheme,
  saveTheme,
  submitAuth,
  updateSessionTheme,
} from './services';

export default function App() {
  const [session, setSession] = useState<AuthSession | null>(() =>
    getCurrentSession()
  );
  const [themeId, setThemeId] = useState<string>(
    () => getCurrentSession()?.themeId || getSavedTheme('theme1')
  );
  const [authError, setAuthError] = useState<string | null>(null);

  useEffect(() => {
    saveTheme(themeId);
  }, [themeId]);

  const handleChangeTheme = (nextThemeId: string) => {
    setThemeId(nextThemeId);
    if (session) {
      updateSessionTheme(nextThemeId);
      setSession((prev) => (prev ? { ...prev, themeId: nextThemeId } : prev));
    } else {
      saveTheme(nextThemeId);
    }
  };

  const handleSubmitAuth = (payload: AuthSubmitPayload) => {
    const result = submitAuth(payload);

    if (!result.ok) {
      setAuthError(result.message);
      return;
    }

    setAuthError(null);
    setThemeId(result.session.themeId);
    setSession(result.session);
  };

  const handleLogout = () => {
    clearSession();
    localStorage.removeItem('kopintar_user');
    setAuthError(null);
    setSession(null);
  };

  if (!session) {
    return (
      <AuthScreen
        initialThemeId={themeId}
        externalError={authError}
        onThemeChange={handleChangeTheme}
        onSubmitAuth={handleSubmitAuth}
        onSuccess={(nextSession) => {
          setAuthError(null);
          setThemeId(nextSession.themeId);
          setSession(nextSession);
        }}
      />
    );
  }

  return (
    <Home
      themeId={themeId}
      onChangeTheme={handleChangeTheme}
      onLogout={handleLogout}
    />
  );
}
