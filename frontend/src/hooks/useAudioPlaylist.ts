import { useCallback, useEffect, useRef, useState } from 'react';

/** Anything with a direct stream URL can be queued. */
export interface PlayableTrack {
  id: string;
  streamUrl: string;
}

export interface AudioPlaylistState {
  index: number;
  isPlaying: boolean;
  positionSec: number;
  durationSec: number;
  volume: number;
  error: string | null;
}

/**
 * Drives a plain <audio> element over a list of stream URLs.
 *
 * Unlike the Spotify embed, this gives Kopintar real volume, seek and
 * auto-advance control, which is what makes a custom pixel deck possible.
 */
export function useAudioPlaylist(tracks: PlayableTrack[]) {
  const [index, setIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [positionSec, setPositionSec] = useState(0);
  const [durationSec, setDurationSec] = useState(0);
  const [volume, setVolumeState] = useState(0.5);
  const [error, setError] = useState<string | null>(null);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const trackCountRef = useRef(tracks.length);
  const shouldPlayRef = useRef(false);
  const currentUrlRef = useRef('');

  useEffect(() => {
    trackCountRef.current = tracks.length;
  }, [tracks.length]);

  // One element for the whole playlist; state arrives through its events,
  // never set synchronously from an effect body.
  useEffect(() => {
    const audio = new Audio();
    audio.preload = 'metadata';
    audioRef.current = audio;

    const onTimeUpdate = () => setPositionSec(audio.currentTime);
    const onLoadedMetadata = () =>
      setDurationSec(Number.isFinite(audio.duration) ? audio.duration : 0);
    const onPlay = () => {
      setIsPlaying(true);
      setError(null);
    };
    const onPause = () => setIsPlaying(false);
    const onError = () => {
      const code = audio.error?.code;
      const detail =
        code === 4
          ? 'the server refused it'
          : code === 2
          ? 'the network dropped'
          : `media error ${code ?? '?'}`;
      setError(`This track could not be streamed (${detail}).`);
    };
    const onEnded = () => {
      const count = trackCountRef.current;
      if (count === 0) return;
      shouldPlayRef.current = true;
      setIndex((current) => (current + 1) % count);
    };

    audio.addEventListener('timeupdate', onTimeUpdate);
    audio.addEventListener('loadedmetadata', onLoadedMetadata);
    audio.addEventListener('play', onPlay);
    audio.addEventListener('pause', onPause);
    audio.addEventListener('error', onError);
    audio.addEventListener('ended', onEnded);

    return () => {
      audio.removeEventListener('timeupdate', onTimeUpdate);
      audio.removeEventListener('loadedmetadata', onLoadedMetadata);
      audio.removeEventListener('play', onPlay);
      audio.removeEventListener('pause', onPause);
      audio.removeEventListener('error', onError);
      audio.removeEventListener('ended', onEnded);
      audio.pause();
      audio.removeAttribute('src');
      audio.load();
      audioRef.current = null;
    };
  }, []);

  const currentTrack: PlayableTrack | undefined = tracks[index];
  const currentUrl = currentTrack?.streamUrl ?? '';

  // Point the element at the selected track; only resume if the listener
  // was already playing, so nothing starts without a gesture.
  useEffect(() => {
    currentUrlRef.current = currentUrl;
    const audio = audioRef.current;
    if (!audio || !currentUrl) return;
    audio.src = currentUrl;
    audio.load();
    if (shouldPlayRef.current) {
      void audio.play().catch(() => undefined);
    }
  }, [currentUrl]);

  useEffect(() => {
    const audio = audioRef.current;
    if (audio) audio.volume = volume;
  }, [volume]);

  const play = useCallback(() => {
    const audio = audioRef.current;
    if (!audio) {
      setError('The audio player did not start up.');
      return;
    }

    // Attach the source here too: a silent no-op was hiding real failures.
    if (!audio.src) {
      if (!currentUrlRef.current) {
        setError('No playable track is loaded.');
        return;
      }
      audio.src = currentUrlRef.current;
      audio.load();
    }

    shouldPlayRef.current = true;
    void audio.play().catch((err: unknown) => {
      const name = err instanceof Error ? err.name : 'Error';
      setError(`Playback failed (${name}).`);
    });
  }, []);

  const pause = useCallback(() => {
    shouldPlayRef.current = false;
    audioRef.current?.pause();
  }, []);

  const toggle = useCallback(() => {
    const audio = audioRef.current;
    if (!audio) return;
    if (audio.paused) {
      play();
    } else {
      pause();
    }
  }, [play, pause]);

  const step = useCallback((delta: number) => {
    const count = trackCountRef.current;
    if (count === 0) return;
    setIndex((current) => (current + delta + count) % count);
  }, []);

  const next = useCallback(() => step(1), [step]);
  const previous = useCallback(() => step(-1), [step]);

  const seek = useCallback((seconds: number) => {
    const audio = audioRef.current;
    if (audio && Number.isFinite(audio.duration)) {
      audio.currentTime = Math.max(0, Math.min(audio.duration, seconds));
    }
  }, []);

  const setVolume = useCallback((value: number) => {
    setVolumeState(Math.max(0, Math.min(1, value)));
  }, []);

  /** Jump straight to a track and start it. */
  const playAt = useCallback((target: number) => {
    shouldPlayRef.current = true;
    setIndex(target);
  }, []);

  const state: AudioPlaylistState = {
    index,
    isPlaying,
    positionSec,
    durationSec,
    volume,
    error,
  };

  return {
    ...state,
    currentTrack,
    play,
    pause,
    toggle,
    next,
    previous,
    seek,
    setVolume,
    playAt,
  };
}
