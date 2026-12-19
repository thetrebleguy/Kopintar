import React, { useEffect, useRef, useState } from 'react';
import { useSpotifyPlayer } from '../../hooks';
import { SpotifyPicks } from './SpotifyPicks';

interface SpotifyDeckProps {
  /** Spotify URIs recommended for this session; never empty */
  tracks: string[];
  /** Increment to pause this player once, when something else takes over */
  pauseSignal: number;
  onPlaybackStart: () => void;
}

function formatClock(ms: number): string {
  const totalSeconds = Math.max(0, Math.floor(ms / 1000));
  const mins = Math.floor(totalSeconds / 60);
  const secs = totalSeconds % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

const pixelLabel: React.CSSProperties = {
  fontFamily: 'var(--font-pixel)',
};

const subtleButton: React.CSSProperties = {
  fontFamily: 'var(--font-pixel)',
  backgroundColor: 'var(--cafe-surface)',
  color: 'var(--cafe-ink)',
};

export const SpotifyDeck: React.FC<SpotifyDeckProps> = ({
  tracks,
  pauseSignal,
  onPlaybackStart,
}) => {
  const {
    status,
    error,
    nowPlaying,
    connect,
    disconnect,
    playTracks,
    togglePlay,
    nextTrack,
    previousTrack,
    pause,
    setVolume,
  } = useSpotifyPlayer();

  const [volume, setVolumeState] = useState(50);
  const [isConnecting, setIsConnecting] = useState(false);
  const wasPlayingRef = useRef(false);

  const isLive = status === 'ready';
  const busy = isConnecting || status === 'connecting';
  const isPlaying = Boolean(nowPlaying && !nowPlaying.isPaused);

  // Hand the cafe station a chance to stand down the moment Spotify starts.
  useEffect(() => {
    if (isPlaying && !wasPlayingRef.current) onPlaybackStart();
    wasPlayingRef.current = isPlaying;
  }, [isPlaying, onPlaybackStart]);

  useEffect(() => {
    if (pauseSignal > 0) pause();
  }, [pauseSignal, pause]);

  const handleConnect = async () => {
    setIsConnecting(true);
    await connect();
    setIsConnecting(false);
  };

  const progress =
    nowPlaying && nowPlaying.durationMs > 0
      ? Math.min(100, (nowPlaying.positionMs / nowPlaying.durationMs) * 100)
      : 0;

  return (
    <section
      aria-label="Spotify"
      className="space-y-2.5 pb-3 border-b border-[var(--cafe-divider)]"
    >
      <div className="flex items-center justify-between gap-2">
        <h4 className="text-[10px] font-bold uppercase" style={pixelLabel}>
          AI Picks
        </h4>

        {status !== 'unconfigured' && (
          <button
            type="button"
            disabled={busy}
            onClick={isLive ? disconnect : () => void handleConnect()}
            title={
              isLive
                ? 'Disconnect this Spotify account'
                : 'Play full tracks in Kopintar with Spotify Premium'
            }
            className="text-[9px] font-bold uppercase underline underline-offset-2 cursor-pointer disabled:opacity-60 shrink-0"
            style={{ ...pixelLabel, color: 'var(--cafe-ink-muted)' }}
          >
            {busy ? 'Linking...' : isLive ? 'Unlink' : 'Link Premium'}
          </button>
        )}
      </div>

      {isLive ? (
        <>
          <div className="flex items-center gap-2.5">
            <div
              className="w-12 h-12 shrink-0 border-2 overflow-hidden"
              style={{
                borderColor: 'var(--cafe-border)',
                backgroundColor: 'var(--cafe-surface-muted)',
              }}
            >
              {nowPlaying?.albumImage && (
                <img
                  src={nowPlaying.albumImage}
                  alt=""
                  className="w-full h-full object-cover"
                  style={{ imageRendering: 'pixelated' }}
                />
              )}
            </div>

            <div className="min-w-0 flex-1">
              <p className="text-xs font-bold truncate">
                {nowPlaying?.name ?? 'Ready to brew a playlist'}
              </p>
              <p
                className="text-[11px] truncate"
                style={{ color: 'var(--cafe-ink-muted)' }}
              >
                {nowPlaying?.artists ?? `${tracks.length} tracks queued`}
              </p>
              <p
                className="text-xs tabular-nums mt-0.5"
                style={{
                  fontFamily: 'var(--font-vt)',
                  color: 'var(--cafe-ink-muted)',
                }}
              >
                {formatClock(nowPlaying?.positionMs ?? 0)} /{' '}
                {formatClock(nowPlaying?.durationMs ?? 0)}
              </p>
            </div>
          </div>

          <div
            className="w-full h-1.5 border-2"
            style={{
              backgroundColor: 'var(--cafe-surface-muted)',
              borderColor: 'var(--cafe-border)',
            }}
          >
            <div
              className="h-full transition-all duration-500"
              style={{
                width: `${progress}%`,
                backgroundColor: 'var(--cafe-matcha)',
              }}
            />
          </div>

          {nowPlaying ? (
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={previousTrack}
                className="retro-btn px-2 py-1 text-[9px] font-bold uppercase cursor-pointer"
                style={subtleButton}
              >
                Prev
              </button>
              <button
                type="button"
                onClick={togglePlay}
                className="retro-btn px-3 py-1 text-[9px] font-bold uppercase text-[#FFFDF8] cursor-pointer"
                style={{
                  ...pixelLabel,
                  backgroundColor: isPlaying
                    ? 'var(--cafe-terracotta)'
                    : 'var(--cafe-matcha)',
                }}
              >
                {isPlaying ? 'Pause' : 'Play'}
              </button>
              <button
                type="button"
                onClick={nextTrack}
                className="retro-btn px-2 py-1 text-[9px] font-bold uppercase cursor-pointer"
                style={subtleButton}
              >
                Next
              </button>

              <input
                type="range"
                aria-label="Spotify volume"
                min={0}
                max={100}
                value={volume}
                onChange={(e) => {
                  const next = Number(e.target.value);
                  setVolumeState(next);
                  setVolume(next / 100);
                }}
                className="pixel-slider pixel-slider-matcha flex-1 min-w-0"
              />
            </div>
          ) : (
            <button
              type="button"
              onClick={() => void playTracks(tracks)}
              className="retro-btn w-full px-3 py-1.5 text-[10px] font-bold uppercase text-[#FFFDF8] cursor-pointer"
              style={{ ...pixelLabel, backgroundColor: 'var(--cafe-matcha)' }}
            >
              ▶ Play AI Picks
            </button>
          )}
        </>
      ) : (
        <>
          {/* The embed is the working player here, so it leads. Anything about
              linking stays out of its way unless something actually failed. */}
          <SpotifyPicks
            tracks={tracks}
            pauseSignal={pauseSignal}
            onPlaybackStart={onPlaybackStart}
          />

          {error && (
            <p
              role="status"
              className="text-[11px]"
              style={{ color: 'var(--cafe-terracotta)' }}
            >
              {error}
            </p>
          )}
        </>
      )}
    </section>
  );
};
