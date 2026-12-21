import React, { useEffect, useRef, useState } from 'react';
import {
  loadSpotifyIframeApi,
  type SpotifyController,
} from '../../services/spotify';

interface SpotifyPreviewProps {
  /** Track being auditioned from the Cafe Menu */
  uri: string;
  onClose: () => void;
  /** Fired once audio starts, so other players can stand down */
  onPlaybackStart: () => void;
}

const PREVIEW_HEIGHT = 80;

export const SpotifyPreview: React.FC<SpotifyPreviewProps> = ({
  uri,
  onClose,
  onPlaybackStart,
}) => {
  const hostRef = useRef<HTMLDivElement>(null);
  const controllerRef = useRef<SpotifyController | null>(null);
  const initialUriRef = useRef(uri);
  const isPlayingRef = useRef(false);
  const [failed, setFailed] = useState(false);

  // Build the controller once; later previews reuse it via loadUri below.
  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    let cancelled = false;

    loadSpotifyIframeApi()
      .then((api) => {
        if (cancelled) return;
        // Spotify swaps this node for its iframe, so React must not own it.
        const mountPoint = document.createElement('div');
        host.replaceChildren(mountPoint);

        api.createController(
          mountPoint,
          { uri: initialUriRef.current, width: '100%', height: PREVIEW_HEIGHT },
          (controller) => {
            if (cancelled) {
              controller.destroy();
              return;
            }
            controllerRef.current = controller;
            controller.addListener('ready', () => controller.play());
            controller.addListener('playback_update', ({ data }) => {
              if (data.isPaused || isPlayingRef.current) return;
              isPlayingRef.current = true;
              onPlaybackStart();
            });
          }
        );
      })
      .catch(() => {
        if (!cancelled) setFailed(true);
      });

    return () => {
      cancelled = true;
      controllerRef.current?.destroy();
      controllerRef.current = null;
      host.replaceChildren();
    };
  }, [onPlaybackStart]);

  // Auditioning a different track reuses the same embed.
  useEffect(() => {
    const controller = controllerRef.current;
    if (!controller) return;
    controller.loadUri(uri);
    controller.play();
  }, [uri]);

  return (
    <div
      className="sticky top-0 z-10 space-y-1.5 -mx-1 px-1 py-2 border-b-2"
      style={{
        backgroundColor: 'var(--cafe-surface)',
        borderColor: 'var(--cafe-border)',
      }}
      aria-label="Track preview"
    >
      <div className="flex items-center justify-between gap-2">
        <span
          className="text-[9px] font-bold uppercase"
          style={{
            fontFamily: 'var(--font-pixel)',
            color: 'var(--cafe-ink-muted)',
          }}
        >
          Tasting
        </span>
        <button
          type="button"
          onClick={onClose}
          className="text-[9px] font-bold uppercase underline underline-offset-2 cursor-pointer"
          style={{
            fontFamily: 'var(--font-pixel)',
            color: 'var(--cafe-ink-muted)',
          }}
        >
          Close
        </button>
      </div>

      <div
        className="relative overflow-hidden border-2"
        style={{
          height: PREVIEW_HEIGHT,
          backgroundColor: 'var(--cafe-surface-muted)',
          borderColor: 'var(--cafe-border)',
          boxShadow: '2px 2px 0px var(--cafe-shadow-color)',
        }}
      >
        <div ref={hostRef} className="h-full" />
        {failed && (
          <p
            role="status"
            className="absolute inset-0 flex items-center justify-center text-center text-[11px] px-3 pointer-events-none"
            style={{
              backgroundColor: 'var(--cafe-surface-muted)',
              color: 'var(--cafe-ink-muted)',
            }}
          >
            Preview could not load. Check your connection.
          </p>
        )}
      </div>
    </div>
  );
};
