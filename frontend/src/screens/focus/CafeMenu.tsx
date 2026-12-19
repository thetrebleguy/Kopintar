import React, { useCallback, useEffect, useState } from 'react';
import { fetchMusicPool } from '../../services/api';
import { fetchTrackPreview } from '../../services/spotify';
import { SpotifyPreview } from './SpotifyPreview';
import type { AudioStrategy } from '../../types';

interface CafeMenuProps {
  /** Arm the AI chose for this session; silence_mode has no catalogue */
  strategy: AudioStrategy;
  /** URIs already queued for the session */
  queue: string[];
  onAdd: (uri: string) => void;
  /** Fired when a preview starts, so other players can stand down */
  onPreviewStart: () => void;
}

const PAGE_SIZE = 10;

const BROWSABLE_ARMS: { id: AudioStrategy; label: string }[] = [
  { id: 'moderate_lofi', label: 'Lo-Fi' },
  { id: 'deep_focus_ambient', label: 'Ambient' },
  { id: 'energetic_instrumental', label: 'Upbeat' },
];

const pixelLabel: React.CSSProperties = { fontFamily: 'var(--font-pixel)' };

const smallButton: React.CSSProperties = {
  ...pixelLabel,
  backgroundColor: 'var(--cafe-surface)',
  color: 'var(--cafe-ink)',
};

/** silence_mode has no tracks, so browsing falls back to the calmest arm. */
function toBrowsableArm(strategy: AudioStrategy): AudioStrategy {
  return strategy === 'silence_mode' ? 'moderate_lofi' : strategy;
}

export const CafeMenu: React.FC<CafeMenuProps> = ({
  strategy,
  queue,
  onAdd,
  onPreviewStart,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [arm, setArm] = useState<AudioStrategy>(() => toBrowsableArm(strategy));
  const [offset, setOffset] = useState(0);
  const [uris, setUris] = useState<string[]>([]);
  const [total, setTotal] = useState(0);
  const [titles, setTitles] = useState<Record<string, string>>({});
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [previewUri, setPreviewUri] = useState<string | null>(null);

  /** Called from the handlers that change what the effect will fetch. */
  const beginLoad = useCallback(() => {
    setIsLoading(true);
    setError(null);
  }, []);

  useEffect(() => {
    if (!isOpen) return;
    let cancelled = false;

    fetchMusicPool({ strategy: arm, offset, limit: PAGE_SIZE })
      .then((pool) => {
        if (cancelled) return;
        setUris(pool.uris);
        setTotal(pool.total);
        setIsLoading(false);

        // Titles live only on Spotify, so fill each row in as it arrives.
        pool.uris.forEach((uri) => {
          void fetchTrackPreview(uri).then(({ title }) => {
            if (cancelled) return;
            setTitles((prev) => (prev[uri] ? prev : { ...prev, [uri]: title }));
          });
        });
      })
      .catch(() => {
        if (cancelled) return;
        setIsLoading(false);
        setError('Could not reach the cafe menu. Is the backend running?');
      });

    return () => {
      cancelled = true;
    };
  }, [isOpen, arm, offset]);

  const handleSurprise = useCallback(async () => {
    try {
      const probe = await fetchMusicPool({ strategy: arm, offset: 0, limit: 1 });
      const randomOffset = Math.floor(Math.random() * Math.max(1, probe.total));
      const pick = await fetchMusicPool({
        strategy: arm,
        offset: randomOffset,
        limit: 1,
      });
      const uri = pick.uris[0];
      if (uri && !queue.includes(uri)) onAdd(uri);
    } catch {
      setError('Could not reach the cafe menu. Is the backend running?');
    }
  }, [arm, queue, onAdd]);

  const pageStart = total === 0 ? 0 : offset + 1;
  const pageEnd = Math.min(offset + PAGE_SIZE, total);
  const hasPrev = offset > 0;
  const hasNext = offset + PAGE_SIZE < total;

  return (
    <section aria-label="Cafe menu" className="space-y-2">
      <div className="flex items-center gap-1.5">
        <button
          type="button"
          onClick={() => {
            if (!isOpen) beginLoad();
            setIsOpen((open) => !open);
          }}
          aria-expanded={isOpen}
          className="retro-btn flex-1 px-2.5 py-1 text-[9px] font-bold uppercase cursor-pointer"
          style={smallButton}
        >
          {isOpen ? '▾ Cafe Menu' : '▸ Cafe Menu'}
          {total > 0 && (
            <span
              className="ml-1.5 text-xs tabular-nums"
              style={{
                fontFamily: 'var(--font-vt)',
                color: 'var(--cafe-ink-muted)',
              }}
            >
              {total}
            </span>
          )}
        </button>
        <button
          type="button"
          onClick={() => void handleSurprise()}
          title="Let the AI pick a track for you"
          className="retro-btn px-2.5 py-1 text-[9px] font-bold uppercase text-[#FFFDF8] cursor-pointer"
          style={{ ...pixelLabel, backgroundColor: 'var(--cafe-terracotta)' }}
        >
          ✦ Surprise
        </button>
      </div>

      {isOpen && (
        <div className="space-y-2">
          <div className="flex gap-1">
            {BROWSABLE_ARMS.map((option) => {
              const selected = option.id === arm;
              return (
                <button
                  key={option.id}
                  type="button"
                  onClick={() => {
                    if (option.id === arm) return;
                    beginLoad();
                    setArm(option.id);
                    setOffset(0);
                  }}
                  className="flex-1 px-1.5 py-1 border-2 text-[9px] font-bold uppercase cursor-pointer"
                  style={{
                    ...pixelLabel,
                    backgroundColor: selected
                      ? 'var(--cafe-matcha-tint)'
                      : 'var(--cafe-surface)',
                    borderColor: selected
                      ? 'var(--cafe-border)'
                      : 'transparent',
                    color: 'var(--cafe-ink)',
                  }}
                >
                  {option.label}
                </button>
              );
            })}
          </div>

          {previewUri && (
            <SpotifyPreview
              uri={previewUri}
              onClose={() => setPreviewUri(null)}
              onPlaybackStart={onPreviewStart}
            />
          )}

          {error ? (
            <p
              role="status"
              className="text-[11px]"
              style={{ color: 'var(--cafe-ink-muted)' }}
            >
              {error}
            </p>
          ) : (
            <>
              <ul className="space-y-1">
                {isLoading && uris.length === 0 && (
                  <li
                    className="text-[11px] py-2 text-center"
                    style={{ color: 'var(--cafe-ink-muted)' }}
                  >
                    Reading the menu...
                  </li>
                )}

                {uris.map((uri, index) => {
                  const queued = queue.includes(uri);
                  return (
                    <li
                      key={uri}
                      className="group flex items-center gap-1.5 py-0.5 px-1 min-w-0 hover:bg-[var(--cafe-surface-muted)]"
                    >
                      <span
                        className="text-xs tabular-nums shrink-0 w-6"
                        style={{
                          fontFamily: 'var(--font-vt)',
                          color: 'var(--cafe-ink-muted)',
                        }}
                      >
                        {offset + index + 1}
                      </span>
                      <span className="text-xs truncate flex-1 min-w-0">
                        {titles[uri] ?? 'Loading...'}
                      </span>
                      <button
                        type="button"
                        onClick={() => setPreviewUri(uri)}
                        aria-label={`Preview ${titles[uri] ?? 'track'}`}
                        className="retro-btn px-1.5 py-0.5 text-[9px] font-bold uppercase cursor-pointer shrink-0"
                        style={smallButton}
                      >
                        Taste
                      </button>
                      <button
                        type="button"
                        disabled={queued}
                        onClick={() => onAdd(uri)}
                        aria-label={`Add ${titles[uri] ?? 'track'} to the queue`}
                        className="retro-btn px-1.5 py-0.5 text-[9px] font-bold uppercase text-[#FFFDF8] cursor-pointer shrink-0 disabled:opacity-45"
                        style={{
                          ...pixelLabel,
                          backgroundColor: 'var(--cafe-matcha)',
                        }}
                      >
                        {queued ? 'In' : 'Add'}
                      </button>
                    </li>
                  );
                })}
              </ul>

              <div className="flex items-center justify-between gap-2">
                <button
                  type="button"
                  disabled={!hasPrev}
                  onClick={() => {
                    beginLoad();
                    setOffset((o) => Math.max(0, o - PAGE_SIZE));
                  }}
                  className="retro-btn px-2 py-0.5 text-[9px] font-bold uppercase cursor-pointer disabled:opacity-45"
                  style={smallButton}
                >
                  Prev
                </button>
                <span
                  className="text-xs tabular-nums"
                  style={{
                    fontFamily: 'var(--font-vt)',
                    color: 'var(--cafe-ink-muted)',
                  }}
                >
                  {pageStart}-{pageEnd} of {total}
                </span>
                <button
                  type="button"
                  disabled={!hasNext}
                  onClick={() => {
                    beginLoad();
                    setOffset((o) => o + PAGE_SIZE);
                  }}
                  className="retro-btn px-2 py-0.5 text-[9px] font-bold uppercase cursor-pointer disabled:opacity-45"
                  style={smallButton}
                >
                  Next
                </button>
              </div>
            </>
          )}

        </div>
      )}
    </section>
  );
};
