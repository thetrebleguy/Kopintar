import React, { useCallback, useState } from 'react';
import { PixelRadioIcon, RetroWindow } from '../../os';
import { QUIET_STATION } from '../../data/themes';
import { CafeMenu } from './CafeMenu';
import { SpotifyDeck } from './SpotifyDeck';
import { fetchTrackPreview } from '../../services/spotify';
import type { AudioStrategy } from '../../types';

interface CafeRadioWindowProps {
  isOpen: boolean;
  isMinimized: boolean;
  isActive: boolean;
  zIndex: number;
  onFocus: () => void;
  onMinimize: () => void;
  onClose: () => void;
  /** Audio arm the LinUCB bandit chose for this session */
  strategy: AudioStrategy;
  /** Spotify URIs queued for this session; starts as the AI's 3 picks */
  tracks: string[];
  onAddTrack: (uri: string) => void;
  onRemoveTrack: (uri: string) => void;
}

const pixelLabel: React.CSSProperties = { fontFamily: 'var(--font-pixel)' };

export const CafeRadioWindow: React.FC<CafeRadioWindowProps> = ({
  isOpen,
  isMinimized,
  isActive,
  zIndex,
  onFocus,
  onMinimize,
  onClose,
  strategy,
  tracks,
  onAddTrack,
  onRemoveTrack,
}) => {
  // Bumping this pauses whatever else is playing, exactly once.
  const [pauseSignal, setPauseSignal] = useState(0);
  const [queueTitles, setQueueTitles] = useState<Record<string, string>>({});

  const requestPause = useCallback(() => setPauseSignal((n) => n + 1), []);

  const isQuietSession = strategy === 'silence_mode';

  // Queue rows need titles too, and the lookup is cached per URI.
  React.useEffect(() => {
    let cancelled = false;
    tracks.forEach((uri) => {
      void fetchTrackPreview(uri).then(({ title }) => {
        if (cancelled) return;
        setQueueTitles((prev) => (prev[uri] ? prev : { ...prev, [uri]: title }));
      });
    });
    return () => {
      cancelled = true;
    };
  }, [tracks]);

  return (
    <RetroWindow
      title="Cafe Radio"
      badge={tracks.length > 0 ? `${tracks.length} CUPS` : undefined}
      icon={<PixelRadioIcon size={13} />}
      isOpen={isOpen}
      isMinimized={isMinimized}
      keepMounted
      isActive={isActive}
      zIndex={zIndex}
      initialOffset={{ x: -200, y: -30 }}
      onFocus={onFocus}
      onMinimize={onMinimize}
      onClose={onClose}
      className="w-[90vw] max-w-[360px]"
    >
      <div className="space-y-4">
        {/* Shown only when the bandit actually chose silence; otherwise it
            is just a dead row competing with the player. */}
        {isQuietSession && (
          <div
            className="flex items-center justify-between gap-2 px-2.5 py-1.5 border-2"
            style={{
              backgroundColor: 'var(--cafe-matcha-tint)',
              borderColor: 'var(--cafe-border)',
            }}
          >
            <div className="min-w-0">
              <p
                className="text-[9px] font-bold uppercase truncate"
                style={pixelLabel}
              >
                {QUIET_STATION.name}
              </p>
              <p
                className="text-[11px] truncate"
                style={{ color: 'var(--cafe-ink-muted)' }}
              >
                The AI suggests silence for this session.
              </p>
            </div>
            <span
              className="text-xs shrink-0"
              style={{
                fontFamily: 'var(--font-vt)',
                color: 'var(--cafe-matcha)',
              }}
            >
              ● ON
            </span>
          </div>
        )}

        {tracks.length > 0 && (
          <SpotifyDeck
            tracks={tracks}
            pauseSignal={pauseSignal}
            onPlaybackStart={requestPause}
          />
        )}

        {/* Session queue, editable from the menu below. */}
        <section aria-label="Session queue" className="space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <h4 className="text-[10px] font-bold uppercase" style={pixelLabel}>
              Your Order
            </h4>
            {tracks.length > 0 && (
              <span
                className="text-xs tabular-nums"
                style={{
                  fontFamily: 'var(--font-vt)',
                  color: 'var(--cafe-ink-muted)',
                }}
              >
                {tracks.length} {tracks.length === 1 ? 'track' : 'tracks'}
              </span>
            )}
          </div>

          {tracks.length === 0 ? (
            <p className="text-[11px]" style={{ color: 'var(--cafe-ink-muted)' }}>
              No tracks yet. Add some from the menu below, or hit Surprise.
            </p>
          ) : (
            <ul className="space-y-1">
              {tracks.map((uri, index) => (
                <li
                  key={uri}
                  className="group flex items-center gap-1.5 min-w-0 px-1 py-0.5 hover:bg-[var(--cafe-surface-muted)]"
                >
                  <span
                    className="text-xs tabular-nums shrink-0 w-4"
                    style={{
                      fontFamily: 'var(--font-vt)',
                      color: 'var(--cafe-ink-muted)',
                    }}
                  >
                    {index + 1}
                  </span>
                  <span className="text-xs truncate flex-1 min-w-0">
                    {queueTitles[uri] ?? 'Loading...'}
                  </span>
                  <button
                    type="button"
                    onClick={() => onRemoveTrack(uri)}
                    aria-label={`Remove ${queueTitles[uri] ?? 'track'} from the queue`}
                    title="Remove from your order"
                    className="w-5 h-5 flex items-center justify-center text-xs shrink-0 cursor-pointer opacity-40 group-hover:opacity-100 hover:text-[var(--cafe-terracotta)]"
                  >
                    ×
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>

        <div className="pt-3 border-t border-[var(--cafe-divider)]">
          <CafeMenu
            key={strategy}
            strategy={strategy}
            queue={tracks}
            onAdd={onAddTrack}
            onPreviewStart={requestPause}
          />
        </div>
      </div>
    </RetroWindow>
  );
};
