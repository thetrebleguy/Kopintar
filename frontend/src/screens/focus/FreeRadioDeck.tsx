import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useAudioPlaylist } from '../../hooks';
import {
  fetchJamendoTracks,
  isJamendoConfigured,
  isSilentArm,
  type JamendoTrack,
} from '../../services/jamendo';
import type { AudioStrategy } from '../../types';

interface FreeRadioDeckProps {
  /** Audio arm the LinUCB bandit chose; it selects the Jamendo query */
  strategy: AudioStrategy;
  /** True while a different player holds the floor */
  shouldPause: boolean;
  onPlaybackStart: () => void;
}

const PAGE_SIZE = 20;
const MAX_OFFSET = 180;

const pixelLabel: React.CSSProperties = { fontFamily: 'var(--font-pixel)' };

const subtleButton: React.CSSProperties = {
  ...pixelLabel,
  backgroundColor: 'var(--cafe-surface)',
  color: 'var(--cafe-ink)',
};

function formatClock(totalSeconds: number): string {
  const safe = Number.isFinite(totalSeconds) ? Math.max(0, totalSeconds) : 0;
  const mins = Math.floor(safe / 60);
  const secs = Math.floor(safe % 60);
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export const FreeRadioDeck: React.FC<FreeRadioDeckProps> = ({
  strategy,
  shouldPause,
  onPlaybackStart,
}) => {
  const [tracks, setTracks] = useState<JamendoTrack[]>([]);
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>(
    'loading'
  );
  const [message, setMessage] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  const player = useAudioPlaylist(tracks);
  const { isPlaying, pause, playAt } = player;
  const wasPlayingRef = useRef(false);

  const configured = isJamendoConfigured();
  const silent = isSilentArm(strategy);

  useEffect(() => {
    if (!configured || silent) return;
    let cancelled = false;

    // A random window keeps repeat sessions from hearing the same 20 songs.
    const offset = Math.floor(Math.random() * MAX_OFFSET);
    fetchJamendoTracks({ strategy, limit: PAGE_SIZE, offset })
      .then((result) => {
        if (cancelled) return;
        setTracks(result);
        setStatus(result.length > 0 ? 'ready' : 'error');
        setMessage(
          result.length > 0 ? null : 'No free tracks came back for this mood.'
        );
      })
      .catch((err: Error) => {
        if (cancelled) return;
        setStatus('error');
        setMessage(err.message);
      });

    return () => {
      cancelled = true;
    };
  }, [configured, silent, strategy, reloadKey]);

  useEffect(() => {
    if (isPlaying && !wasPlayingRef.current) onPlaybackStart();
    wasPlayingRef.current = isPlaying;
  }, [isPlaying, onPlaybackStart]);

  useEffect(() => {
    if (shouldPause) pause();
  }, [shouldPause, pause]);

  const handleShuffle = useCallback(() => {
    setStatus('loading');
    setMessage(null);
    setReloadKey((key) => key + 1);
  }, []);

  // Nothing to offer: stay out of the way rather than explain plumbing.
  if (!configured || silent) return null;

  const track = player.currentTrack
    ? tracks.find((t) => t.id === player.currentTrack?.id)
    : undefined;
  const progress =
    player.durationSec > 0
      ? Math.min(100, (player.positionSec / player.durationSec) * 100)
      : 0;

  return (
    <section
      aria-label="Free radio"
      className="space-y-2.5 pb-3 border-b border-[var(--cafe-divider)]"
    >
      <div className="flex items-center justify-between gap-2">
        <h4 className="text-[10px] font-bold uppercase" style={pixelLabel}>
          Free Radio
        </h4>
        <button
          type="button"
          onClick={handleShuffle}
          title="Fetch a different batch of free tracks"
          className="text-[9px] font-bold uppercase underline underline-offset-2 cursor-pointer shrink-0"
          style={{ ...pixelLabel, color: 'var(--cafe-ink-muted)' }}
        >
          Reshuffle
        </button>
      </div>

      {status !== 'ready' ? (
        <p
          role="status"
          className="text-[11px]"
          style={{
            color:
              status === 'error'
                ? 'var(--cafe-terracotta)'
                : 'var(--cafe-ink-muted)',
          }}
        >
          {status === 'loading'
            ? 'Tuning the free radio...'
            : (message ?? 'Free radio is unavailable right now.')}
        </p>
      ) : (
        <>
          <div className="flex items-center gap-2.5">
            <div
              className="w-12 h-12 shrink-0 border-2 overflow-hidden"
              style={{
                borderColor: 'var(--cafe-border)',
                backgroundColor: 'var(--cafe-surface-muted)',
              }}
            >
              {track?.coverUrl && (
                <img
                  src={track.coverUrl}
                  alt=""
                  className="w-full h-full object-cover"
                  style={{ imageRendering: 'pixelated' }}
                />
              )}
            </div>

            <div className="min-w-0 flex-1">
              <p className="text-xs font-bold truncate">
                {track?.title ?? 'Ready to play'}
              </p>
              <p
                className="text-[11px] truncate"
                style={{ color: 'var(--cafe-ink-muted)' }}
              >
                {track?.artist ?? `${tracks.length} free tracks`}
              </p>
              <p
                className="text-xs tabular-nums mt-0.5"
                style={{
                  fontFamily: 'var(--font-vt)',
                  color: 'var(--cafe-ink-muted)',
                }}
              >
                {formatClock(player.positionSec)} /{' '}
                {formatClock(player.durationSec || (track?.durationSec ?? 0))}
              </p>
            </div>
          </div>

          <input
            type="range"
            aria-label="Seek"
            min={0}
            max={100}
            step={0.5}
            value={progress}
            onChange={(e) =>
              player.seek((Number(e.target.value) / 100) * player.durationSec)
            }
            className="pixel-slider pixel-slider-matcha w-full"
          />

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={player.previous}
              className="retro-btn px-2 py-1 text-[9px] font-bold uppercase cursor-pointer"
              style={subtleButton}
            >
              Prev
            </button>
            <button
              type="button"
              onClick={player.toggle}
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
              onClick={player.next}
              className="retro-btn px-2 py-1 text-[9px] font-bold uppercase cursor-pointer"
              style={subtleButton}
            >
              Next
            </button>

            <input
              type="range"
              aria-label="Free radio volume"
              min={0}
              max={100}
              value={Math.round(player.volume * 100)}
              onChange={(e) => player.setVolume(Number(e.target.value) / 100)}
              className="pixel-slider pixel-slider-matcha flex-1 min-w-0"
            />
          </div>

          {player.error && (
            <p
              role="status"
              className="text-[11px]"
              style={{ color: 'var(--cafe-terracotta)' }}
            >
              {player.error}
            </p>
          )}

          <ul className="space-y-0.5 max-h-28 overflow-y-auto pixel-scroll">
            {tracks.map((item, itemIndex) => (
              <li key={item.id}>
                <button
                  type="button"
                  onClick={() => playAt(itemIndex)}
                  className="w-full flex items-center gap-1.5 px-1 py-0.5 text-left cursor-pointer hover:bg-[var(--cafe-surface-muted)]"
                  style={{
                    backgroundColor:
                      itemIndex === player.index
                        ? 'var(--cafe-matcha-tint)'
                        : undefined,
                  }}
                >
                  <span
                    className="text-xs tabular-nums shrink-0 w-5"
                    style={{
                      fontFamily: 'var(--font-vt)',
                      color: 'var(--cafe-ink-muted)',
                    }}
                  >
                    {itemIndex + 1}
                  </span>
                  <span className="text-xs truncate flex-1 min-w-0">
                    {item.title}
                  </span>
                </button>
              </li>
            ))}
          </ul>

          {/* Creative Commons asks that the artist and licence stay visible. */}
          {track && (
            <p
              className="text-[11px] truncate"
              style={{ color: 'var(--cafe-ink-muted)' }}
            >
              <a
                href={track.pageUrl}
                target="_blank"
                rel="noreferrer"
                className="underline underline-offset-2"
              >
                {track.artist}
              </a>{' '}
              on Jamendo ·{' '}
              <a
                href={track.licenseUrl}
                target="_blank"
                rel="noreferrer"
                className="underline underline-offset-2"
              >
                CC licence
              </a>
            </p>
          )}
        </>
      )}
    </section>
  );
};
