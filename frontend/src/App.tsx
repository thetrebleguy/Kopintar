import { useEffect, useState } from 'react';
import { Home } from './pages/Home';
import { AuthScreen } from './AuthScreen';

interface SessionUser {
  name?: string;
  email: string;
  themeId: string;
}

const THEME_STORAGE_KEY = 'kopintar_theme';
const USER_STORAGE_KEY = 'kopintar_user';

export default function App() {
  const [themeId, setThemeId] = useState<string>(() => {
    return localStorage.getItem(THEME_STORAGE_KEY) || 'theme1';
  });

  const [user, setUser] = useState<SessionUser | null>(() => {
    try {
      const raw = localStorage.getItem(USER_STORAGE_KEY);
      return raw ? (JSON.parse(raw) as SessionUser) : null;
    } catch {
      return null;
    }
  });

  useEffect(() => {
    document.documentElement.dataset.theme = themeId;
    localStorage.setItem(THEME_STORAGE_KEY, themeId);
  }, [themeId]);

  if (!user) {
    return (
      <AuthScreen
        initialThemeId={themeId}
        onSuccess={(session) => {
          setThemeId(session.themeId);
          setUser(session);
          localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(session));
        }}
      />
    );
  }

  return <Home />;
}