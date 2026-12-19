import type { AuthMode, AuthSession } from '../AuthScreen';

interface StoredUser {
  name: string;
  email: string;
  password: string;
  themeId: string;
}

const USERS_KEY = 'kopintar_users_v1';
const SESSION_KEY = 'kopintar_session_v1';
const THEME_KEY = 'kopintar_theme_v1';

function readUsers(): StoredUser[] {
  try {
    const raw = localStorage.getItem(USERS_KEY);
    return raw ? (JSON.parse(raw) as StoredUser[]) : [];
  } catch {
    return [];
  }
}

function writeUsers(users: StoredUser[]): void {
  localStorage.setItem(USERS_KEY, JSON.stringify(users));
}

export function getSavedTheme(fallback = 'theme1'): string {
  return localStorage.getItem(THEME_KEY) || fallback;
}

export function saveTheme(themeId: string): void {
  localStorage.setItem(THEME_KEY, themeId);
  document.documentElement.dataset.theme = themeId;
}

export function getCurrentSession(): AuthSession | null {
  try {
    const raw = localStorage.getItem(SESSION_KEY);
    return raw ? (JSON.parse(raw) as AuthSession) : null;
  } catch {
    return null;
  }
}

export function clearSession(): void {
  localStorage.removeItem(SESSION_KEY);
}

export function submitAuth(params: {
  mode: AuthMode;
  name?: string;
  email: string;
  password: string;
  themeId: string;
}): { ok: true; session: AuthSession } | { ok: false; message: string } {
  const normalizedEmail = params.email.trim().toLowerCase();
  const users = readUsers();

  if (params.mode === 'register') {
    const exists = users.some((u) => u.email === normalizedEmail);
    if (exists) {
      return { ok: false, message: 'Email sudah terdaftar. Silakan login.' };
    }

    const newUser: StoredUser = {
      name: (params.name || 'Barista').trim(),
      email: normalizedEmail,
      password: params.password,
      themeId: params.themeId,
    };

    console.log(
      '[authService] register attempt:',
      normalizedEmail,
      'current count:',
      users.length
    );
    writeUsers([...users, newUser]);
    console.log('[authService] users after write:', readUsers().length);

    const session: AuthSession = {
      name: newUser.name,
      email: newUser.email,
      themeId: newUser.themeId,
    };
    localStorage.setItem(SESSION_KEY, JSON.stringify(session));
    saveTheme(session.themeId);
    return { ok: true, session };
  }

  const found = users.find((u) => u.email === normalizedEmail);
  if (!found || found.password !== params.password) {
    return { ok: false, message: 'Email atau password salah.' };
  }

  const session: AuthSession = {
    name: found.name,
    email: found.email,
    themeId: params.themeId || found.themeId,
  };
  localStorage.setItem(SESSION_KEY, JSON.stringify(session));
  saveTheme(session.themeId);
  return { ok: true, session };
}