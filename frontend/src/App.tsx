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
} from './services';

export default function App() {
  const [themeId, setThemeId] = useState<string>(() => getSavedTheme('theme1'));
  const [session, setSession] = useState<AuthSession | null>(() =>
    getCurrentSession()
  );
  const [authError, setAuthError] = useState<string | null>(null);

  useEffect(() => {
    saveTheme(themeId);
  }, [themeId]);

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
        onSubmitAuth={handleSubmitAuth}
        onSuccess={(nextSession) => {
          setAuthError(null);
          setThemeId(nextSession.themeId);
          setSession(nextSession);
        }}
      />
    );
  }

  return <Home onLogout={handleLogout} />;
}