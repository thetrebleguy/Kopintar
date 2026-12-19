// Minimal typings and loader for the Spotify iFrame API:
// https://developer.spotify.com/documentation/embeds/references/iframe-api

export interface SpotifyPlaybackUpdate {
  data: {
    isPaused: boolean;
    isBuffering: boolean;
    /** Milliseconds */
    duration: number;
    /** Milliseconds */
    position: number;
  };
}

export interface SpotifyController {
  loadUri: (uri: string) => void;
  play: () => void;
  pause: () => void;
  destroy: () => void;
  addListener(event: 'ready', callback: () => void): void;
  addListener(
    event: 'playback_update',
    callback: (update: SpotifyPlaybackUpdate) => void
  ): void;
}

interface SpotifyIframeApi {
  createController: (
    element: HTMLElement,
    options: { uri: string; width?: string | number; height?: string | number },
    callback: (controller: SpotifyController) => void
  ) => void;
}

declare global {
  interface Window {
    onSpotifyIframeApiReady?: (api: SpotifyIframeApi) => void;
  }
}

const IFRAME_API_SRC = 'https://open.spotify.com/embed/iframe-api/v1';

let apiPromise: Promise<SpotifyIframeApi> | null = null;

/** Loads the Spotify script once and reuses it; a failed load can be retried. */
export function loadSpotifyIframeApi(): Promise<SpotifyIframeApi> {
  apiPromise ??= new Promise<SpotifyIframeApi>((resolve, reject) => {
    const script = document.createElement('script');
    window.onSpotifyIframeApiReady = resolve;
    script.src = IFRAME_API_SRC;
    script.async = true;
    script.onerror = () => {
      script.remove();
      apiPromise = null;
      reject(new Error('Could not load the Spotify player'));
    };
    document.body.appendChild(script);
  });
  return apiPromise;
}

/** spotify:track:abc -> https://open.spotify.com/track/abc */
export function spotifyUriToUrl(uri: string): string {
  const [, type, id] = uri.split(':');
  return `https://open.spotify.com/${type}/${id}`;
}
