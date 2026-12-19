import React, { useCallback, useEffect, useRef, useState } from 'react';
import { PixelRadioIcon, RetroWindow } from '../../os';
import { RADIO_STATIONS } from '../../data/themes';
import { useSoundEffect } from '../../hooks';
import type { RadioStation } from '../../types';
import { SpotifyPicks } from './SpotifyPicks';

interface CafeRadioWindowProps {
  isOpen: boolean;
  isMinimized: boolean;
  isActive: boolean;
  zIndex: number;
  onFocus: () => void;
  onMinimize: () => void;
  onClose: () => void;
  selectedStationId: RadioStation['id'];
  onSelectStation: (id: RadioStation['id']) => void;
  /** Spotify URIs for the current focus session; empty when there are none */
  spotifyTracks: string[];
}

export const CafeRadioWindow: React.FC<CafeRadioWindowProps> = ({
  isOpen,
  isMinimized,
  isActive,
  zIndex,
  onFocus,
  onMinimize,
  onClose,
  selectedStationId,
  onSelectStation,
  spotifyTracks,
}) => {
  const [isPlaying, setIsPlaying] = useState(false);
  const [volume, setVolume] = useState(35);

  const audioCtxRef = useRef<AudioContext | null>(null);
  const gainRef = useRef<GainNode | null>(null);
  const oscRef = useRef<OscillatorNode | null>(null);
  const volumeRef = useRef<number>(volume);
  const { play: playSound, stopAll: stopAudioFiles, setVolume: setAudioVolume } =
    useSoundEffect();

  const activeStation =
    RADIO_STATIONS.find((s) => s.id === selectedStationId) ??
    RADIO_STATIONS[0];

  const stopSynth = useCallback(() => {
    if (oscRef.current) {
      try {
        oscRef.current.stop();
        oscRef.current.disconnect();
      } catch {
        // Ignore already stopped oscillator
      }
      oscRef.current = null;
    }
    if (gainRef.current) {
      gainRef.current.disconnect();
      gainRef.current = null;
    }
  }, []);

  const startSynth = useCallback((toneHz: number) => {
    if (toneHz === 0) return;
    try {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext })
          .webkitAudioContext;
      if (!audioCtxRef.current) {
        audioCtxRef.current = new AudioCtx();
      }
      const ctx = audioCtxRef.current;
      if (ctx.state === 'suspended') {
        void ctx.resume();
      }

      stopSynth();
      const osc = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const gain = ctx.createGain();

      osc.type = 'sine';
      osc.frequency.value = toneHz;
      filter.type = 'lowpass';
      filter.frequency.value = 340;
      gain.gain.value = (volumeRef.current / 100) * 0.04;

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      osc.start();

      oscRef.current = osc;
      gainRef.current = gain;
    } catch {
      // Browser audio context unavailable
    }
  }, [stopSynth]);

  useEffect(() => {
    if (!isPlaying || activeStation.toneHz === 0) {
      stopAudioFiles();
      stopSynth();
      return;
    }

    stopAudioFiles();
    stopSynth();

    const soundKey = activeStation.id === 'vinyl_rain' ? 'rain' : 'cafe';
    playSound(soundKey, {
      loop: true,
      volume: volumeRef.current / 100,
      onFallback: () => startSynth(activeStation.toneHz),
    });

    return () => {
      stopAudioFiles();
      stopSynth();
    };
  }, [
    isPlaying,
    activeStation.id,
    activeStation.toneHz,
    playSound,
    stopAudioFiles,
    startSynth,
    stopSynth,
  ]);

  useEffect(() => {
    volumeRef.current = volume;
    setAudioVolume('cafe', volume / 100);
    setAudioVolume('rain', volume / 100);
    if (gainRef.current) {
      gainRef.current.gain.value = (volume / 100) * 0.04;
    }
  }, [volume, setAudioVolume]);

  useEffect(() => {
    return () => {
      stopAudioFiles();
      stopSynth();
      if (audioCtxRef.current) {
        void audioCtxRef.current.close();
      }
    };
  }, [stopAudioFiles, stopSynth]);

  const isMutedStation = activeStation.toneHz === 0;
  const pauseStation = useCallback(() => setIsPlaying(false), []);

  return (
    <RetroWindow
      title="Cafe Radio"
      badge={isPlaying && !isMutedStation ? 'ON AIR' : undefined}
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
      className="w-[90vw] max-w-[320px]"
    >
      <div className="space-y-4">
        {spotifyTracks.length > 0 && (
          <SpotifyPicks
            key={spotifyTracks.join()}
            tracks={spotifyTracks}
            pauseRequested={isPlaying}
            onPlaybackStart={pauseStation}
          />
        )}

        <div className="flex items-center justify-between gap-2 pb-3 border-b border-[var(--cafe-divider)]">
          <div className="min-w-0">
            <h3
              className="text-[11px] font-bold uppercase truncate"
              style={{ fontFamily: 'var(--font-pixel)' }}
            >
              {activeStation.name}
            </h3>
            <p
              className="text-[11px] mt-0.5 truncate"
              style={{ color: 'var(--cafe-ink-muted)' }}
            >
              {activeStation.subtitle}
            </p>
          </div>

          <div className="flex items-end gap-1 h-5 shrink-0" aria-hidden="true">
            {[0, 1, 2, 3].map((bar) => (
              <span
                key={bar}
                className={`w-1.5 border ${
                  isPlaying && !isMutedStation ? 'animate-pixel-eq' : ''
                }`}
                style={{
                  height: isPlaying && !isMutedStation ? '18px' : '6px',
                  backgroundColor:
                    bar % 2 === 0
                      ? 'var(--cafe-matcha)'
                      : 'var(--cafe-terracotta)',
                  borderColor: 'var(--cafe-border)',
                  animationDelay: `${bar * 0.16}s`,
                }}
              />
            ))}
          </div>
        </div>

        <div className="flex items-center gap-2.5 pb-3 border-b border-[var(--cafe-divider)]">
          <button
            type="button"
            disabled={isMutedStation}
            onClick={() => {
              playSound('switch', { volume: 0.35 });
              setIsPlaying((p) => !p);
            }}
            className="retro-btn px-3 py-1 text-[10px] font-bold uppercase text-[#FFFDF8] cursor-pointer disabled:opacity-50"
            style={{
              fontFamily: 'var(--font-pixel)',
              backgroundColor: isPlaying
                ? 'var(--cafe-terracotta)'
                : 'var(--cafe-matcha)',
            }}
          >
            {isMutedStation ? 'Silent' : isPlaying ? 'Pause' : 'Play'}
          </button>

          <div className="flex-1 flex items-center gap-2 min-w-0">
            <span
              className="text-[9px] font-bold uppercase shrink-0"
              style={{ fontFamily: 'var(--font-pixel)' }}
            >
              Vol
            </span>
            <input
              type="range"
              aria-label="Cafe Radio volume"
              min={0}
              max={100}
              value={volume}
              onChange={(e) => setVolume(Number(e.target.value))}
              className="pixel-slider pixel-slider-matcha"
            />
          </div>
        </div>

        <div className="space-y-1">
          {RADIO_STATIONS.map((station) => {
            const selected = station.id === activeStation.id;
            return (
              <button
                key={station.id}
                type="button"
                onClick={() => {
                  playSound('switch', { volume: 0.35 });
                  onSelectStation(station.id);
                  if (station.toneHz === 0) setIsPlaying(false);
                }}
                className="w-full text-left px-2.5 py-1.5 border-2 flex items-center justify-between gap-2 text-xs cursor-pointer transition-colors"
                style={{
                  backgroundColor: selected
                    ? 'var(--cafe-matcha-tint)'
                    : 'var(--cafe-surface)',
                  borderColor: selected ? 'var(--cafe-border)' : 'transparent',
                }}
              >
                <span className="font-medium truncate">{station.name}</span>
                <span
                  className="text-xs leading-none shrink-0"
                  style={{
                    fontFamily: 'var(--font-vt)',
                    color: selected
                      ? 'var(--cafe-matcha)'
                      : 'var(--cafe-ink-muted)',
                  }}
                >
                  {selected ? '● ON' : station.bpmLabel}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </RetroWindow>
  );
};
