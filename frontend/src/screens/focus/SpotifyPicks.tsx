import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  loadSpotifyIframeApi,
  spotifyUriToUrl,
  type SpotifyController,
} from '../../services/spotify';

interface SpotifyPicksProps {
  /** Spotify URIs recommended for this session; must not be empty */
  tracks: string[];
  /** Increment to pause this player once, when something else takes over */
  pauseSignal: number;
  onPlaybackStart: () => void;
}

const PLAYER_HEIGHT = 80;
const TRACK_END_THRESHOLD_MS = 1500;

const smallButtonStyle: React.CSSProperties = {
  fontFamily: 'var(--font-pixel)',
  backgroundColor: 'var(--cafe-surface)',
  color: 'var(--cafe-ink)',
};

export const SpotifyPicks: React.FC<SpotifyPicksProps> = ({
  tracks,
  pauseSignal,
  onPlaybackStart,
}) => {
  const [trackIndex, setTrackIndex] = useState(0);
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>(
    'loading'
  );
  const [reloadKey, setReloadKey] = useState(0);

  const hostRef = useRef<HTMLDivElement>(null);
  const controllerRef = useRef<SpotifyController | null>(null);
  const trackIndexRef = useRef(0);
  const isPlayingRef = useRef(false);
  const nearEndRef = useRef(false);

  const goToTrack = useCallback(
    (index: number) => {
      const next = (index + tracks.length) % tracks.length;
      trackIndexRef.current = next;
      nearEndRef.current = false;
      setTrackIndex(next);
      controllerRef.current?.loadUri(tracks[next]);
      controllerRef.current?.play();
    },
    [tracks]
  );

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    let cancelled = false;

    loadSpotifyIframeApi()
      .then((api) => {
        if (cancelled) return;
        // Spotify replaces this element with its iframe, so React must not own it.
        const mountPoint = document.createElement('div');
        host.replaceChildren(mountPoint);

        api.createController(
          mountPoint,
          {
            uri: tracks[trackIndexRef.current],
            width: '100%',
            height: PLAYER_HEIGHT,
          },
          (controller) => {
            if (cancelled) {
              controller.destroy();
              return;
            }
            controllerRef.current = controller;
            controller.addListener('ready', () => {
              if (!cancelled) setStatus('ready');
            });
            controller.addListener('playback_update', ({ data }) => {
              if (cancelled) return;
              const { isPaused, duration, position } = data;

              if (!isPaused && !isPlayingRef.current) onPlaybackStart();
              isPlayingRef.current = !isPaused;

              if (!isPaused) {
                nearEndRef.current =
                  duration > 0 && duration - position < TRACK_END_THRESHOLD_MS;
              } else if (nearEndRef.current) {
                goToTrack(trackIndexRef.current + 1);
              }
            });
          }
        );
      })
      .catch(() => {
        if (!cancelled) setStatus('error');
      });

    return () => {
      cancelled = true;
      controllerRef.current?.destroy();
      controllerRef.current = null;
      isPlayingRef.current = false;
      nearEndRef.current = false;
      host.replaceChildren();
    };
  }, [tracks, reloadKey, goToTrack, onPlaybackStart]);

  useEffect(() => {
    if (pauseSignal === 0) return;
    nearEndRef.current = false;
    controllerRef.current?.pause();
  }, [pauseSignal]);

  const handleReload = () => {
    setStatus('loading');
    setReloadKey((k) => k + 1);
  };

  return (
    <section aria-label="Spotify preview player" className="space-y-2">
      <div className="flex items-center justify-between gap-2">
        <h4
          className="text-[10px] font-bold uppercase"
          style={{ fontFamily: 'var(--font-pixel)' }}
        >
          Track {trackIndex + 1}/{tracks.length}
        </h4>
        <div className="flex gap-1.5">
          <button
            type="button"
            disabled={status !== 'ready'}
            onClick={() => goToTrack(trackIndex - 1)}
            className="retro-btn px-2 py-1 text-[9px] font-bold uppercase cursor-pointer disabled:opacity-50"
            style={smallButtonStyle}
          >
            Prev
          </button>
          <button
            type="button"
            disabled={status !== 'ready'}
            onClick={() => goToTrack(trackIndex + 1)}
            className="retro-btn px-2 py-1 text-[9px] font-bold uppercase cursor-pointer disabled:opacity-50"
            style={smallButtonStyle}
          >
            Next
          </button>
        </div>
      </div>

      {/* Spotify's own iframe cannot be restyled, so a pixel frame at least
          seats it inside the cafe OS instead of floating on the window. */}
      <div
        className="relative overflow-hidden border-2"
        style={{
          height: PLAYER_HEIGHT,
          backgroundColor: 'var(--cafe-surface-muted)',
          borderColor: 'var(--cafe-border)',
          boxShadow: '2px 2px 0px var(--cafe-shadow-color)',
        }}
      >
        <div ref={hostRef} className="h-full" />
        {status !== 'ready' && (
          <p
            role="status"
            className="absolute inset-0 flex items-center justify-center text-center text-[11px] px-3 pointer-events-none"
            style={{
              backgroundColor: 'var(--cafe-surface-muted)',
              color: 'var(--cafe-ink-muted)',
            }}
          >
            {status === 'loading'
              ? 'Tuning in to Spotify...'
              : "Spotify didn't load. Check your connection, then reload."}
          </p>
        )}
      </div>

      <p className="text-[11px]" style={{ color: 'var(--cafe-ink-muted)' }}>
        Only hearing previews?{' '}
        <a
          href={spotifyUriToUrl(tracks[trackIndex])}
          target="_blank"
          rel="noreferrer"
          className="underline underline-offset-2"
        >
          Log in to Spotify
        </a>
        , then{' '}
        <button
          type="button"
          onClick={handleReload}
          className="underline underline-offset-2 cursor-pointer"
        >
          reload the player
        </button>
        .
      </p>
    </section>
  );
};
