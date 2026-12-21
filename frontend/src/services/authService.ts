import type { User } from '@supabase/supabase-js';
import type { AuthMode, AuthSession } from '../AuthScreen';
import { getUiPaletteForTheme } from '../data/themes';
import { isSupabaseConfigured, supabase } from './supabase';

interface StoredUser {
  name: string;
  email: string;
  password: string;
  themeId: string;
  cupsBrewed?: number;
}

export type AuthSubmitResult =
  | {
      ok: true;
      session: AuthSession;
      needsEmailConfirmation?: false;
    }
  | {
      ok: true;
      session: null;
      needsEmailConfirmation: true;
      message: string;
    }
  | {
      ok: false;
      message: string;
    };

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
  document.documentElement.dataset.theme = getUiPaletteForTheme(themeId);
  document.documentElement.dataset.themeId = themeId;
}

export function getCurrentSession(): AuthSession | null {
  if (isSupabaseConfigured) return null;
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

interface ProfileRecord {
  display_name?: string | null;
  theme_id?: string | null;
  cups_brewed?: number | null;
}

async function fetchProfileRecord(
  userId: string
): Promise<ProfileRecord | null> {
  if (!supabase) return null;
  try {
    const { data, error } = await supabase
      .from('profiles')
      .select('display_name, theme_id, cups_brewed')
      .eq('id', userId)
      .maybeSingle();

    if (error) {
      // Fallback if cups_brewed column hasn't been added yet in Supabase
      if (error.message.toLowerCase().includes('cups_brewed')) {
        const retry = await supabase
          .from('profiles')
          .select('display_name, theme_id')
          .eq('id', userId)
          .maybeSingle();
        if (!retry.error) return retry.data;
      }
      console.warn('[authService] profiles fetch failed:', error.message, error);
      return null;
    }
    return data;
  } catch (err) {
    console.warn('[authService] profiles fetch exception:', err);
    return null;
  }
}

async function upsertProfileRecord(params: {
  id: string;
  displayName?: string;
  themeId?: string;
  cupsBrewed?: number;
}): Promise<boolean> {
  if (!supabase) return false;
  try {
    const row: Record<string, unknown> = {
      id: params.id,
      updated_at: new Date().toISOString(),
    };
    if (params.displayName !== undefined) {
      row.display_name = params.displayName || 'Barista';
    }
    if (params.themeId !== undefined) {
      row.theme_id = params.themeId;
    }
    if (params.cupsBrewed !== undefined) {
      row.cups_brewed = params.cupsBrewed;
    }

    const { error } = await supabase
      .from('profiles')
      .upsert(row, { onConflict: 'id' });

    if (error) {
      // Retry without cups_brewed if that column hasn't been added yet
      if (
        params.cupsBrewed !== undefined &&
        error.message.toLowerCase().includes('cups_brewed')
      ) {
        const fallbackRow = { ...row };
        delete fallbackRow.cups_brewed;
        const retry = await supabase
          .from('profiles')
          .upsert(fallbackRow, { onConflict: 'id' });
        if (!retry.error) return true;
      }
      console.error(
        '[authService] profiles upsert failed:',
        error.message,
        error
      );
      return false;
    }
    return true;
  } catch (err) {
    console.error('[authService] profiles upsert exception:', err);
    return false;
  }
}

async function buildSessionFromSupabaseUser(
  user: User,
  preferredThemeId?: string
): Promise<AuthSession> {
  const metadata = (user.user_metadata ?? {}) as {
    name?: string;
    theme_id?: string;
    cups_brewed?: number;
  };
  const profile = await fetchProfileRecord(user.id);

  const resolvedThemeId =
    preferredThemeId ||
    profile?.theme_id ||
    metadata.theme_id ||
    getSavedTheme('theme1');

  const resolvedName =
    profile?.display_name ||
    metadata.name ||
    user.email?.split('@')[0] ||
    'Barista';

  const resolvedCups =
    typeof profile?.cups_brewed === 'number'
      ? profile.cups_brewed
      : typeof metadata.cups_brewed === 'number'
      ? metadata.cups_brewed
      : 0;

  if (!profile) {
    await upsertProfileRecord({
      id: user.id,
      displayName: resolvedName,
      themeId: resolvedThemeId,
      cupsBrewed: resolvedCups,
    });
  }

  saveTheme(resolvedThemeId);

  return {
    name: resolvedName,
    email: user.email || '',
    themeId: resolvedThemeId,
    cupsBrewed: resolvedCups,
  };
}

export async function restoreAuthSession(): Promise<AuthSession | null> {
  if (supabase) {
    const { data, error } = await supabase.auth.getSession();
    if (error || !data.session?.user) {
      return null;
    }
    return buildSessionFromSupabaseUser(data.session.user);
  }

  return getCurrentSession();
}

export function subscribeAuthState(
  onSessionChange: (session: AuthSession | null) => void
): () => void {
  if (!supabase) return () => {};

  const {
    data: { subscription },
  } = supabase.auth.onAuthStateChange((_event, nextSession) => {
    if (!nextSession?.user) {
      onSessionChange(null);
      return;
    }
    void buildSessionFromSupabaseUser(nextSession.user).then(onSessionChange);
  });

  return () => {
    subscription.unsubscribe();
  };
}

export async function updateSessionTheme(themeId: string): Promise<void> {
  saveTheme(themeId);

  if (supabase) {
    const { data } = await supabase.auth.getSession();
    const user = data.session?.user;
    if (!user) return;

    await Promise.allSettled([
      supabase.auth.updateUser({ data: { theme_id: themeId } }),
      upsertProfileRecord({
        id: user.id,
        themeId,
      }),
    ]);
    return;
  }

  const current = getCurrentSession();
  if (!current) return;

  const updatedSession: AuthSession = { ...current, themeId };
  localStorage.setItem(SESSION_KEY, JSON.stringify(updatedSession));

  const users = readUsers();
  const nextUsers = users.map((u) =>
    u.email === current.email ? { ...u, themeId } : u
  );
  writeUsers(nextUsers);
}

export async function updateSessionCupsBrewed(
  cupsBrewed: number
): Promise<void> {
  const safeCount = Math.max(0, Math.floor(cupsBrewed));

  if (supabase) {
    const { data } = await supabase.auth.getSession();
    const user = data.session?.user;
    if (!user) return;

    await Promise.allSettled([
      supabase.auth.updateUser({ data: { cups_brewed: safeCount } }),
      upsertProfileRecord({
        id: user.id,
        cupsBrewed: safeCount,
      }),
    ]);
    return;
  }

  const current = getCurrentSession();
  if (!current) return;

  const updatedSession: AuthSession = { ...current, cupsBrewed: safeCount };
  localStorage.setItem(SESSION_KEY, JSON.stringify(updatedSession));

  const users = readUsers();
  const nextUsers = users.map((u) =>
    u.email === current.email ? { ...u, cupsBrewed: safeCount } : u
  );
  writeUsers(nextUsers);
}

export async function updateSessionDisplayName(
  displayName: string
): Promise<void> {
  const trimmed = displayName.trim();
  if (!trimmed) return;

  if (supabase) {
    const { data } = await supabase.auth.getSession();
    const user = data.session?.user;
    if (!user) return;

    await Promise.allSettled([
      supabase.auth.updateUser({ data: { name: trimmed } }),
      upsertProfileRecord({
        id: user.id,
        displayName: trimmed,
      }),
    ]);
    return;
  }

  const current = getCurrentSession();
  if (!current) return;

  const updatedSession: AuthSession = { ...current, name: trimmed };
  localStorage.setItem(SESSION_KEY, JSON.stringify(updatedSession));

  const users = readUsers();
  const nextUsers = users.map((u) =>
    u.email === current.email ? { ...u, name: trimmed } : u
  );
  writeUsers(nextUsers);
}

export async function signOutAuth(): Promise<void> {
  clearSession();
  localStorage.removeItem('kopintar_user');
  if (supabase) {
    await supabase.auth.signOut();
  }
}

function submitLocalAuth(params: {
  mode: AuthMode;
  name?: string;
  email: string;
  password: string;
  themeId: string;
}): AuthSubmitResult {
  const normalizedEmail = params.email.trim().toLowerCase();
  const users = readUsers();

  if (params.mode === 'register') {
    const exists = users.some((u) => u.email === normalizedEmail);
    if (exists) {
      return {
        ok: false,
        message: 'This email is already registered. Please log in.',
      };
    }

    const newUser: StoredUser = {
      name: (params.name || 'Barista').trim(),
      email: normalizedEmail,
      password: params.password,
      themeId: params.themeId,
      cupsBrewed: 0,
    };

    writeUsers([...users, newUser]);

    const session: AuthSession = {
      name: newUser.name,
      email: newUser.email,
      themeId: newUser.themeId,
      cupsBrewed: 0,
    };
    localStorage.setItem(SESSION_KEY, JSON.stringify(session));
    saveTheme(session.themeId);
    return { ok: true, session };
  }

  const found = users.find((u) => u.email === normalizedEmail);
  if (!found || found.password !== params.password) {
    return { ok: false, message: 'Incorrect email or password.' };
  }

  const selectedThemeId = params.themeId || found.themeId;
  const cupsBrewed = typeof found.cupsBrewed === 'number' ? found.cupsBrewed : 0;
  const updatedUsers = users.map((u) =>
    u.email === found.email ? { ...u, themeId: selectedThemeId } : u
  );
  writeUsers(updatedUsers);

  const session: AuthSession = {
    name: found.name,
    email: found.email,
    themeId: selectedThemeId,
    cupsBrewed,
  };
  localStorage.setItem(SESSION_KEY, JSON.stringify(session));
  saveTheme(session.themeId);
  return { ok: true, session };
}

export async function submitAuth(params: {
  mode: AuthMode;
  name?: string;
  email: string;
  password: string;
  themeId: string;
}): Promise<AuthSubmitResult> {
  if (!supabase) {
    return submitLocalAuth(params);
  }

  const normalizedEmail = params.email.trim().toLowerCase();

  if (params.mode === 'register') {
    const displayName = (params.name || 'Barista').trim();
    const { data, error } = await supabase.auth.signUp({
      email: normalizedEmail,
      password: params.password,
      options: {
        data: {
          name: displayName,
          theme_id: params.themeId,
          cups_brewed: 0,
        },
      },
    });

    if (error) {
      return { ok: false, message: error.message };
    }

    if (data.user && data.user.identities && data.user.identities.length === 0) {
      return {
        ok: false,
        message: 'This email is already registered. Please log in.',
      };
    }

    saveTheme(params.themeId);

    if (!data.session || !data.user) {
      return {
        ok: true,
        session: null,
        needsEmailConfirmation: true,
        message:
          'Account created! Please check your email to confirm your account, then log in.',
      };
    }

    await upsertProfileRecord({
      id: data.user.id,
      displayName,
      themeId: params.themeId,
      cupsBrewed: 0,
    });

    const session = await buildSessionFromSupabaseUser(
      data.user,
      params.themeId
    );
    return { ok: true, session };
  }

  const { data, error } = await supabase.auth.signInWithPassword({
    email: normalizedEmail,
    password: params.password,
  });

  if (error || !data.user) {
    return {
      ok: false,
      message: error?.message || 'Incorrect email or password.',
    };
  }

  const chosenThemeId = params.themeId || getSavedTheme('theme1');

  await Promise.allSettled([
    supabase.auth.updateUser({ data: { theme_id: chosenThemeId } }),
    upsertProfileRecord({
      id: data.user.id,
      themeId: chosenThemeId,
    }),
  ]);

  const session = await buildSessionFromSupabaseUser(data.user, chosenThemeId);
  return { ok: true, session };
}
