import { useCallback, useEffect, useRef, useState } from 'react';
import {
  connectSpotify,
  disconnectSpotify,
  getSpotifyAccessToken,
  isSpotifyConfigured,
  isSpotifyConnected,
} from '../services/spotifyAuth';

const SDK_SRC = 'https://sdk.scdn.co/spotify-player.js';
const DEVICE_NAME = 'Kopintar';
const PLAY_ENDPOINT = 'https://api.spotify.com/v1/me/player/play';
const POSITION_POLL_MS = 1000;

// --- Minimal typings for the Web Playback SDK ------------------------------

interface SdkArtist {
  name: string;
}

interface SdkTrack {
  name: string;
  artists: SdkArtist[];
  duration_ms: number;
  album: { images: { url: string }[] };
}

interface SdkPlaybackState {
  paused: boolean;
  position: number;
  duration: number;
  track_window: { current_track: SdkTrack | null };
}

interface SdkError {
  message: string;
}

interface SdkPlayer {
  connect(): Promise<boolean>;
  disconnect(): void;
  togglePlay(): Promise<void>;
  nextTrack(): Promise<void>;
  previousTrack(): Promise<void>;
  pause(): Promise<void>;
  setVolume(value: number): Promise<void>;
  getCurrentState(): Promise<SdkPlaybackState | null>;
  addListener(event: 'ready', cb: (payload: { device_id: string }) => void): boolean;
  addListener(event: 'not_ready', cb: (payload: { device_id: string }) => void): boolean;
  addListener(
    event: 'player_state_changed',
    cb: (state: SdkPlaybackState | null) => void
  ): boolean;
  addListener(
    event:
      | 'initialization_error'
      | 'authentication_error'
      | 'account_error'
      | 'playback_error',
    cb: (error: SdkError) => void
  ): boolean;
}

interface SdkPlayerOptions {
  name: string;
  getOAuthToken: (cb: (token: string) => void) => void;
  volume?: number;
}

declare global {
  interface Window {
    Spotify?: { Player: new (options: SdkPlayerOptions) => SdkPlayer };
    onSpotifyWebPlaybackSDKReady?: () => void;
  }
}

let sdkPromise: Promise<void> | null = null;

/** Loads the SDK script once; the SDK calls the global hook when it is ready. */
function loadPlaybackSdk(): Promise<void> {
  sdkPromise ??= new Promise<void>((resolve, reject) => {
    if (window.Spotify) {
      resolve();
      return;
    }
    const script = document.createElement('script');
    window.onSpotifyWebPlaybackSDKReady = () => resolve();
    script.src = SDK_SRC;
    script.async = true;
    script.onerror = () => {
      script.remove();
      sdkPromise = null;
      reject(new Error('Could not load the Spotify player.'));
    };
    document.body.appendChild(script);
  });
  return sdkPromise;
}

// --- Public types -----------------------------------------------------------

export type SpotifyStatus =
  | 'unconfigured'
  | 'disconnected'
  | 'connecting'
  | 'ready'
  | 'error';

export interface SpotifyNowPlaying {
  name: string;
  artists: string;
  albumImage: string | null;
  durationMs: number;
  positionMs: number;
  isPaused: boolean;
}

function toNowPlaying(state: SdkPlaybackState): SpotifyNowPlaying | null {
  const track = state.track_window.current_track;
  if (!track) return null;
  return {
    name: track.name,
    artists: track.artists.map((a) => a.name).join(', '),
    albumImage: track.album.images.at(-1)?.url ?? null,
    durationMs: state.duration,
    positionMs: state.position,
    isPaused: state.paused,
  };
}

/**
 * Owns the Spotify Web Playback SDK device, so tracks play inside Kopintar
 * itself instead of relying on a Spotify tab being open elsewhere.
 *
 * Requires a Spotify Premium account: that is what `account_error` reports.
 */
export function useSpotifyPlayer() {
  const [status, setStatus] = useState<SpotifyStatus>(() => {
    if (!isSpotifyConfigured()) return 'unconfigured';
    return isSpotifyConnected() ? 'connecting' : 'disconnected';
  });
  const [error, setError] = useState<string | null>(null);
  const [needsPremium, setNeedsPremium] = useState(false);
  const [nowPlaying, setNowPlaying] = useState<SpotifyNowPlaying | null>(null);

  const playerRef = useRef<SdkPlayer | null>(null);
  const deviceIdRef = useRef<string | null>(null);
  const mountedRef = useRef(true);

  const fail = useCallback((message: string) => {
    if (!mountedRef.current) return;
    setError(message);
    setStatus('error');
  }, []);

  /** Builds the device. Safe to call repeatedly: it only ever builds one. */
  const startPlayer = useCallback(async () => {
    if (playerRef.current) return;
    setStatus('connecting');
    setError(null);

    try {
      await loadPlaybackSdk();
      if (!mountedRef.current || playerRef.current) return;

      const Player = window.Spotify?.Player;
      if (!Player) throw new Error('Spotify player is unavailable.');

      const player = new Player({
        name: DEVICE_NAME,
        volume: 0.5,
        getOAuthToken: (cb) => {
          void getSpotifyAccessToken()
            .then(cb)
            .catch((err: Error) => fail(err.message));
        },
      });
      playerRef.current = player;

      player.addListener('ready', ({ device_id }) => {
        deviceIdRef.current = device_id;
        if (!mountedRef.current) return;
        setStatus('ready');
        setError(null);
      });
      player.addListener('not_ready', () => {
        deviceIdRef.current = null;
      });
      player.addListener('player_state_changed', (state) => {
        if (!mountedRef.current) return;
        setNowPlaying(state ? toNowPlaying(state) : null);
      });
      player.addListener('account_error', () => {
        setNeedsPremium(true);
        fail('Spotify Premium is required to play full tracks here.');
      });
      player.addListener('authentication_error', () => {
        disconnectSpotify();
        fail('Spotify session expired. Connect again.');
      });
      player.addListener('initialization_error', ({ message }) => fail(message));
      player.addListener('playback_error', ({ message }) => fail(message));

      await player.connect();
    } catch (err) {
      fail(err instanceof Error ? err.message : 'Spotify player failed to start.');
    }
  }, [fail]);

  // Reconnect automatically when a previous session is still stored.
  useEffect(() => {
    mountedRef.current = true;
    if (isSpotifyConfigured() && isSpotifyConnected()) {
      void startPlayer();
    }
    return () => {
      mountedRef.current = false;
      playerRef.current?.disconnect();
      playerRef.current = null;
      deviceIdRef.current = null;
    };
  }, [startPlayer]);

  // The SDK only pushes state on change, so tick the progress bar ourselves.
  useEffect(() => {
    if (status !== 'ready' || !nowPlaying || nowPlaying.isPaused) return;
    const timer = window.setInterval(() => {
      void playerRef.current?.getCurrentState().then((state) => {
        if (!mountedRef.current || !state) return;
        setNowPlaying(toNowPlaying(state));
      });
    }, POSITION_POLL_MS);
    return () => window.clearInterval(timer);
  }, [status, nowPlaying]);

  const connect = useCallback(async () => {
    setError(null);
    setNeedsPremium(false);
    try {
      await connectSpotify();
      await startPlayer();
    } catch (err) {
      fail(err instanceof Error ? err.message : 'Could not connect to Spotify.');
    }
  }, [startPlayer, fail]);

  const disconnect = useCallback(() => {
    playerRef.current?.disconnect();
    playerRef.current = null;
    deviceIdRef.current = null;
    disconnectSpotify();
    setNowPlaying(null);
    setNeedsPremium(false);
    setError(null);
    setStatus('disconnected');
  }, []);

  /** Starts the session's recommended tracks on the Kopintar device. */
  const playTracks = useCallback(
    async (uris: string[]) => {
      const deviceId = deviceIdRef.current;
      if (!deviceId || uris.length === 0) return;
      try {
        const token = await getSpotifyAccessToken();
        const response = await fetch(`${PLAY_ENDPOINT}?device_id=${deviceId}`, {
          method: 'PUT',
          headers: {
            Authorization: `Bearer ${token}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ uris }),
        });
        if (response.status === 403) {
          setNeedsPremium(true);
          fail('Spotify Premium is required to play full tracks here.');
        } else if (!response.ok) {
          fail('Spotify could not start this playlist.');
        }
      } catch {
        fail('Spotify could not start this playlist.');
      }
    },
    [fail]
  );

  const togglePlay = useCallback(() => {
    void playerRef.current?.togglePlay();
  }, []);

  const nextTrack = useCallback(() => {
    void playerRef.current?.nextTrack();
  }, []);

  const previousTrack = useCallback(() => {
    void playerRef.current?.previousTrack();
  }, []);

  const pause = useCallback(() => {
    void playerRef.current?.pause();
  }, []);

  const setVolume = useCallback((value: number) => {
    void playerRef.current?.setVolume(Math.max(0, Math.min(1, value)));
  }, []);

  return {
    status,
    error,
    needsPremium,
    nowPlaying,
    connect,
    disconnect,
    playTracks,
    togglePlay,
    nextTrack,
    previousTrack,
    pause,
    setVolume,
  };
}
