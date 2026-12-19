import { useCallback, useEffect, useRef } from 'react';

export type SoundEffectKey =
  | 'click'
  | 'bell'
  | 'brew'
  | 'confirm'
  | 'page'
  | 'quiz_correct'
  | 'quiz_incorrect'
  | 'retro_button_normal'
  | 'switch'
  | 'cafe'
  | 'rain';

const SOUND_PATHS: Record<SoundEffectKey, string> = {
  click: '/assets/audio/click.mp3',
  bell: '/assets/audio/bell.mp3',
  brew: '/assets/audio/brew.mp3',
  confirm: '/assets/audio/confirm.mp3',
  page: '/assets/audio/page.mp3',
  quiz_correct: '/assets/audio/quiz_correct.mp3',
  quiz_incorrect: '/assets/audio/quiz_incorrect.mp3',
  retro_button_normal: '/assets/audio/retro_button_normal.mp3',
  switch: '/assets/audio/switch.mp3',
  cafe: '/assets/audio/cafe.mp3',
  rain: '/assets/audio/rain.mp3',
};

interface PlayOptions {
  volume?: number;
  loop?: boolean;
  onFallback?: () => void;
}

function playFallbackBellChime() {
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext })
        .webkitAudioContext;
    const ctx = new AudioCtx();
    const notes = [523.25, 659.25];
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(0.08, ctx.currentTime + idx * 0.14);
      gain.gain.exponentialRampToValueAtTime(
        0.001,
        ctx.currentTime + idx * 0.14 + 0.35
      );
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(ctx.currentTime + idx * 0.14);
      osc.stop(ctx.currentTime + idx * 0.14 + 0.36);
    });
  } catch {
    // AudioContext blocked or unavailable
  }
}

export function useSoundEffect() {
  const activeAudioRef = useRef<Partial<Record<SoundEffectKey, HTMLAudioElement>>>(
    {}
  );

  const stop = useCallback((key: SoundEffectKey) => {
    const audio = activeAudioRef.current[key];
    if (!audio) return;
    audio.pause();
    audio.currentTime = 0;
    delete activeAudioRef.current[key];
  }, []);

  const stopAll = useCallback(() => {
    (Object.keys(activeAudioRef.current) as SoundEffectKey[]).forEach((key) => {
      stop(key);
    });
  }, [stop]);

  const setVolume = useCallback((key: SoundEffectKey, volume: number) => {
    const audio = activeAudioRef.current[key];
    if (audio) {
      audio.volume = Math.max(0, Math.min(1, volume));
    }
  }, []);

  const play = useCallback(
    (key: SoundEffectKey, options: PlayOptions = {}) => {
      const { volume = 0.6, loop = false, onFallback } = options;
      const src = SOUND_PATHS[key];

      const triggerFallback = () => {
        if (onFallback) {
          onFallback();
        } else if (key === 'bell') {
          playFallbackBellChime();
        }
      };

      try {
        if (loop) {
          stop(key);
        }

        const audio = new Audio(src);
        audio.loop = loop;
        audio.volume = Math.max(0, Math.min(1, volume));

        let fallbackFired = false;
        const handleMissingOrError = () => {
          if (fallbackFired) return;
          fallbackFired = true;
          delete activeAudioRef.current[key];
          triggerFallback();
        };

        audio.addEventListener('error', handleMissingOrError, { once: true });
        if (loop) {
          activeAudioRef.current[key] = audio;
        }

        const playPromise = audio.play();
        if (playPromise) {
          playPromise.catch(handleMissingOrError);
        }
      } catch {
        triggerFallback();
      }
    },
    [stop]
  );

  useEffect(() => stopAll, [stopAll]);

  return { play, stop, stopAll, setVolume };
}
