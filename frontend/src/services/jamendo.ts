// Jamendo API v3.0 — Creative Commons music that plays without any listener
// account, so Kopintar still has real songs for people without Spotify Premium.
// https://developer.jamendo.com/v3.0/tracks

import type { AudioStrategy } from '../types';

const API_URL = 'https://api.jamendo.com/v3.0/tracks/';

export const JAMENDO_CLIENT_ID: string =
  import.meta.env.VITE_JAMENDO_CLIENT_ID ?? '';

export function isJamendoConfigured(): boolean {
  return JAMENDO_CLIENT_ID.trim().length > 0;
}

if (import.meta.env.DEV && !isJamendoConfigured()) {
  console.info(
    '[Kopintar] VITE_JAMENDO_CLIENT_ID is unset, so the free radio has no ' +
      'catalogue. See frontend/.env.local.example.'
  );
}

/**
 * Each bandit arm becomes a Jamendo query, so the LinUCB decision still shapes
 * what a listener hears even when they never connect Spotify.
 */
const ARM_QUERY: Record<AudioStrategy, Record<string, string> | null> = {
  deep_focus_ambient: {
    fuzzytags: 'ambient+meditation+soundscape',
    speed: 'verylow+low',
  },
  moderate_lofi: {
    fuzzytags: 'lounge+chillout+jazz',
    speed: 'low+medium',
  },
  energetic_instrumental: {
    fuzzytags: 'electronic+pop+funk',
    speed: 'high+veryhigh',
  },
  // The bandit asked for quiet; there is nothing to fetch.
  silence_mode: null,
};

/** Shared with every arm: instrumental, song-length, one track per artist. */
const BASE_QUERY: Record<string, string> = {
  format: 'json',
  audioformat: 'mp32',
  vocalinstrumental: 'instrumental',
  durationbetween: '120_420',
  groupby: 'artist_id',
  boost: 'listens_total',
};

interface JamendoRawTrack {
  id: string;
  name: string;
  duration: number;
  artist_name: string;
  album_image: string;
  image: string;
  audio: string;
  shareurl: string;
  license_ccurl: string;
}

interface JamendoResponse {
  headers: {
    status: 'success' | 'failed';
    code: number;
    error_message: string;
    results_count: number;
  };
  results: JamendoRawTrack[];
}

export interface JamendoTrack {
  id: string;
  title: string;
  artist: string;
  /** Direct stream URL, playable in a plain <audio> element */
  streamUrl: string;
  /** Jamendo page for the track, shown as attribution */
  pageUrl: string;
  /** Creative Commons deed this track is released under */
  licenseUrl: string;
  coverUrl: string | null;
  durationSec: number;
}

function normalize(raw: JamendoRawTrack): JamendoTrack {
  return {
    id: raw.id,
    title: raw.name,
    artist: raw.artist_name,
    streamUrl: raw.audio,
    pageUrl: raw.shareurl,
    licenseUrl: raw.license_ccurl,
    // Singles come back with an empty album_image; `image` is the fallback.
    coverUrl: raw.album_image || raw.image || null,
    durationSec: raw.duration,
  };
}

/** True when this arm has no catalogue to offer at all. */
export function isSilentArm(strategy: AudioStrategy): boolean {
  return ARM_QUERY[strategy] === null;
}

export async function fetchJamendoTracks(params: {
  strategy: AudioStrategy;
  limit?: number;
  offset?: number;
}): Promise<JamendoTrack[]> {
  if (!isJamendoConfigured()) {
    throw new Error('Free radio is not configured.');
  }

  const armQuery = ARM_QUERY[params.strategy];
  if (!armQuery) return [];

  const query = new URLSearchParams({
    ...BASE_QUERY,
    ...armQuery,
    client_id: JAMENDO_CLIENT_ID,
    limit: String(params.limit ?? 20),
    offset: String(params.offset ?? 0),
  });

  const response = await fetch(`${API_URL}?${query}`);
  if (!response.ok) {
    throw new Error(`Free radio request failed (${response.status})`);
  }

  // Jamendo reports its own errors inside a 200 response.
  const data = (await response.json()) as JamendoResponse;
  if (data.headers.status !== 'success') {
    throw new Error(data.headers.error_message || 'Free radio rejected the request.');
  }

  return data.results.filter((raw) => raw.audio).map(normalize);
}
