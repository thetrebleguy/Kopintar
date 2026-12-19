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

const OEMBED_URL = 'https://open.spotify.com/oembed';

interface OEmbedResponse {
  title?: string;
  thumbnail_url?: string;
}

export interface SpotifyTrackPreview {
  title: string;
  thumbnail: string | null;
}

const titleCache = new Map<string, Promise<SpotifyTrackPreview>>();

/**
 * Looks up a track's title without any login: the catalogue CSV stores only
 * URIs, and oEmbed is the one Spotify endpoint that needs no access token.
 * Results are cached per URI because the menu re-renders as pages change.
 */
export function fetchTrackPreview(uri: string): Promise<SpotifyTrackPreview> {
  const cached = titleCache.get(uri);
  if (cached) return cached;

  const request = fetch(
    `${OEMBED_URL}?url=${encodeURIComponent(spotifyUriToUrl(uri))}`
  )
    .then(async (response) => {
      if (!response.ok) throw new Error(`oEmbed failed (${response.status})`);
      const data = (await response.json()) as OEmbedResponse;
      return {
        title: data.title?.trim() || 'Untitled track',
        thumbnail: data.thumbnail_url ?? null,
      };
    })
    .catch(() => {
      // Keep the row usable rather than blanking the whole menu.
      titleCache.delete(uri);
      return { title: 'Track unavailable', thumbnail: null };
    });

  titleCache.set(uri, request);
  return request;
}
