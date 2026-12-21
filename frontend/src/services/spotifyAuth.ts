// Spotify Authorization Code flow with PKCE, run entirely in the browser.
// https://developer.spotify.com/documentation/web-api/tutorials/code-pkce-flow

const AUTHORIZE_URL = 'https://accounts.spotify.com/authorize';
const TOKEN_URL = 'https://accounts.spotify.com/api/token';
const STORAGE_KEY = 'kopintar_spotify_token_v1';

/** "streaming" powers the Web Playback SDK; the user-read-* pair is required with it. */
const SCOPES = [
  'streaming',
  'user-read-email',
  'user-read-private',
  'user-read-playback-state',
  'user-modify-playback-state',
].join(' ');

/** Refresh this long before the token actually expires. */
const REFRESH_MARGIN_MS = 60_000;

export const SPOTIFY_CLIENT_ID: string =
  import.meta.env.VITE_SPOTIFY_CLIENT_ID ?? '';

export function isSpotifyConfigured(): boolean {
  return SPOTIFY_CLIENT_ID.trim().length > 0;
}

if (import.meta.env.DEV && !isSpotifyConfigured()) {
  console.info(
    '[Kopintar] VITE_SPOTIFY_CLIENT_ID is unset, so Spotify stays on the 30s ' +
      'preview embed. See frontend/.env.local.example to enable full playback.'
  );
}

/** Must match a Redirect URI registered in the Spotify dashboard, exactly. */
export function getRedirectUri(): string {
  return `${window.location.origin}/`;
}

interface StoredToken {
  accessToken: string;
  refreshToken: string;
  expiresAt: number;
}

interface TokenEndpointResponse {
  access_token: string;
  refresh_token?: string;
  expires_in: number;
}

function readStoredToken(): StoredToken | null {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<StoredToken>;
    if (
      typeof parsed.accessToken !== 'string' ||
      typeof parsed.refreshToken !== 'string' ||
      typeof parsed.expiresAt !== 'number'
    ) {
      return null;
    }
    return parsed as StoredToken;
  } catch {
    return null;
  }
}

function writeStoredToken(token: StoredToken | null): void {
  try {
    if (token) {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(token));
    } else {
      window.localStorage.removeItem(STORAGE_KEY);
    }
  } catch {
    // Storage disabled; the token simply will not survive a reload.
  }
}

function toStoredToken(response: TokenEndpointResponse, fallbackRefresh = ''): StoredToken {
  return {
    accessToken: response.access_token,
    refreshToken: response.refresh_token ?? fallbackRefresh,
    expiresAt: Date.now() + response.expires_in * 1000,
  };
}

export function isSpotifyConnected(): boolean {
  return readStoredToken() !== null;
}

export function disconnectSpotify(): void {
  writeStoredToken(null);
}

// --- PKCE helpers -----------------------------------------------------------

function randomHex(byteLength: number): string {
  const bytes = window.crypto.getRandomValues(new Uint8Array(byteLength));
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}

function base64UrlEncode(bytes: ArrayBuffer): string {
  let binary = '';
  new Uint8Array(bytes).forEach((b) => {
    binary += String.fromCharCode(b);
  });
  return window
    .btoa(binary)
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');
}

async function deriveCodeChallenge(verifier: string): Promise<string> {
  const digest = await window.crypto.subtle.digest(
    'SHA-256',
    new TextEncoder().encode(verifier)
  );
  return base64UrlEncode(digest);
}

// --- Popup authorization ----------------------------------------------------

const AUTH_MESSAGE_TYPE = 'kopintar-spotify-auth';

interface AuthMessage {
  type: typeof AUTH_MESSAGE_TYPE;
  code?: string;
  error?: string;
  state?: string;
}

/**
 * Runs inside the OAuth popup: hands the authorization code to the opener and
 * closes. Call once at startup, before React renders.
 *
 * @returns true when this window is the popup and should render nothing.
 */
export function handleSpotifyAuthRedirect(): boolean {
  const params = new URLSearchParams(window.location.search);
  const code = params.get('code');
  const error = params.get('error');
  if (!code && !error) return false;
  if (!window.opener || window.opener === window) return false;

  const message: AuthMessage = {
    type: AUTH_MESSAGE_TYPE,
    code: code ?? undefined,
    error: error ?? undefined,
    state: params.get('state') ?? undefined,
  };
  window.opener.postMessage(message, window.location.origin);
  window.close();
  return true;
}

async function exchangeCodeForToken(
  code: string,
  verifier: string
): Promise<StoredToken> {
  const response = await fetch(TOKEN_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      grant_type: 'authorization_code',
      code,
      redirect_uri: getRedirectUri(),
      client_id: SPOTIFY_CLIENT_ID,
      code_verifier: verifier,
    }),
  });
  if (!response.ok) {
    throw new Error('Spotify rejected the login. Check the Redirect URI.');
  }
  return toStoredToken((await response.json()) as TokenEndpointResponse);
}

/**
 * Opens the Spotify consent screen in a popup, so the Kopintar page — and any
 * running focus session — is never navigated away from.
 */
export async function connectSpotify(): Promise<void> {
  if (!isSpotifyConfigured()) {
    throw new Error('VITE_SPOTIFY_CLIENT_ID is not set.');
  }
  // Spotify rejects "localhost" redirect URIs outright; only loopback IPs pass.
  if (window.location.hostname === 'localhost') {
    throw new Error('Open Kopintar at http://127.0.0.1:5173 — Spotify rejects localhost.');
  }

  // Opened synchronously, before any await, or the browser blocks it.
  const popup = window.open(
    'about:blank',
    'kopintar-spotify-login',
    'width=480,height=720'
  );
  if (!popup) {
    throw new Error('Allow pop-ups for this site, then try again.');
  }

  const verifier = randomHex(48);
  const state = randomHex(8);

  try {
    const challenge = await deriveCodeChallenge(verifier);
    const query = new URLSearchParams({
      client_id: SPOTIFY_CLIENT_ID,
      response_type: 'code',
      redirect_uri: getRedirectUri(),
      code_challenge_method: 'S256',
      code_challenge: challenge,
      state,
      scope: SCOPES,
    });
    popup.location.href = `${AUTHORIZE_URL}?${query.toString()}`;
  } catch (err) {
    popup.close();
    throw err;
  }

  const code = await new Promise<string>((resolve, reject) => {
    const cleanUp = () => {
      window.removeEventListener('message', onMessage);
      window.clearInterval(closedTimer);
    };

    const onMessage = (event: MessageEvent) => {
      if (event.origin !== window.location.origin) return;
      const data = event.data as AuthMessage | null;
      if (!data || data.type !== AUTH_MESSAGE_TYPE) return;
      cleanUp();
      if (data.state !== state) {
        reject(new Error('Login could not be verified. Try again.'));
      } else if (data.code) {
        resolve(data.code);
      } else {
        reject(new Error('Spotify login was declined.'));
      }
    };

    const closedTimer = window.setInterval(() => {
      if (popup.closed) {
        cleanUp();
        reject(new Error('Login window was closed before finishing.'));
      }
    }, 500);

    window.addEventListener('message', onMessage);
  });

  writeStoredToken(await exchangeCodeForToken(code, verifier));
}

// --- Token access -----------------------------------------------------------

let refreshInFlight: Promise<string> | null = null;

async function refreshAccessToken(stored: StoredToken): Promise<string> {
  const response = await fetch(TOKEN_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      grant_type: 'refresh_token',
      refresh_token: stored.refreshToken,
      client_id: SPOTIFY_CLIENT_ID,
    }),
  });

  if (!response.ok) {
    // The refresh token is dead; force a fresh login rather than looping.
    disconnectSpotify();
    throw new Error('Spotify session expired. Connect again.');
  }

  const refreshed = toStoredToken(
    (await response.json()) as TokenEndpointResponse,
    stored.refreshToken
  );
  writeStoredToken(refreshed);
  return refreshed.accessToken;
}

/** Returns a usable access token, refreshing it first when it is about to expire. */
export async function getSpotifyAccessToken(): Promise<string> {
  const stored = readStoredToken();
  if (!stored) throw new Error('Not connected to Spotify.');

  if (Date.now() < stored.expiresAt - REFRESH_MARGIN_MS) {
    return stored.accessToken;
  }

  refreshInFlight ??= refreshAccessToken(stored).finally(() => {
    refreshInFlight = null;
  });
  return refreshInFlight;
}
