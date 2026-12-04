import React from 'react';
import { Card } from './Card';

interface EnergyCheckInCardProps {
  energyLevel: number;
  stressLevel: number;
  onEnergyChange: (value: number) => void;
  onStressChange: (value: number) => void;
}

const ENERGY_PRESETS = [
  { label: 'Low', value: 0.25 },
  { label: 'Steady', value: 0.6 },
  { label: 'Bright', value: 0.85 },
];

function describeEnergy(level: number): {
  title: string;
  pillClass: string;
} {
  if (level < 0.35) {
    return {
      title: 'Restorative Pace',
      pillClass: 'bg-[#FCF4E8] border-[#E8CFA8] text-[#B46528]',
    };
  }
  if (level < 0.72) {
    return {
      title: 'Steady Window Light',
      pillClass: 'bg-[#EDF5EF] border-[#B7D6C0] text-[#4A7C59]',
    };
  }
  return {
    title: 'Clear & Energized',
    pillClass: 'bg-[#EBF3F7] border-[#B8D4E3] text-[#3B6E8C]',
  };
}

export const EnergyCheckInCard: React.FC<EnergyCheckInCardProps> = ({
  energyLevel,
  stressLevel,
  onEnergyChange,
  onStressChange,
}) => {
  const energyPct = Math.round(energyLevel * 100);
  const stressPct = Math.round(stressLevel * 100);
  const energyState = describeEnergy(energyLevel);
  const isHighStress = stressLevel >= 0.7;

  return (
    <Card
      compact
      stepBadge="02 · Energy Check-In"
      title="How is your energy right now?"
      headerRight={
        <span
          className={`inline-flex items-center px-2.5 py-0.5 rounded-full border text-[11px] font-medium ${energyState.pillClass}`}
        >
          {energyState.title}
        </span>
      }
    >
      <div className="space-y-3.5">
        {/* Energy Level Slider */}
        <div className="space-y-2">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <label
                htmlFor="energy-slider"
                className="text-xs font-semibold text-[#2C241E]"
              >
                Energy Level
              </label>
              <div className="flex items-center gap-1">
                {ENERGY_PRESETS.map((preset) => {
                  const isActive = Math.abs(energyLevel - preset.value) < 0.06;
                  return (
                    <button
                      key={preset.label}
                      type="button"
                      onClick={() => onEnergyChange(preset.value)}
                      className={`px-2 py-0.5 rounded-full text-[10px] font-medium border transition-colors cursor-pointer ${
                        isActive
                          ? 'bg-[#4A7C59] border-[#4A7C59] text-[#FFFDF8]'
                          : 'bg-[#F9F5EB] border-[#D6C7B2] text-[#6B5B4E] hover:bg-[#EDF5EF] hover:border-[#B7D6C0]'
                      }`}
                    >
                      {preset.label}
                    </button>
                  );
                })}
              </div>
            </div>
            <span className="font-mono tabular-nums text-sm font-semibold text-[#4A7C59]">
              {energyPct}%
            </span>
          </div>

          <input
            id="energy-slider"
            type="range"
            min={0}
            max={100}
            step={5}
            value={energyPct}
            onChange={(e) => onEnergyChange(Number(e.target.value) / 100)}
            className="cafe-slider cafe-slider-sage"
          />
        </div>

        {/* Mental Tension / Stress Slider */}
        <div className="space-y-2 pt-1 border-t border-[#EFE8D8]">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <label
                htmlFor="stress-slider"
                className="text-xs font-semibold text-[#2C241E] shrink-0"
              >
                Mental Tension / Stress
              </label>
              {isHighStress && (
                <span className="px-2 py-0.5 rounded-full bg-[#FDF0EF] border border-[#EBC2BF] text-[10px] font-medium text-[#C85A53] truncate">
                  Gentler pace advised
                </span>
              )}
            </div>
            <span
              className={`font-mono tabular-nums text-sm font-semibold ${
                isHighStress ? 'text-[#C85A53]' : 'text-[#D97736]'
              }`}
            >
              {stressPct}%
            </span>
          </div>

          <input
            id="stress-slider"
            type="range"
            min={0}
            max={100}
            step={5}
            value={stressPct}
            onChange={(e) => onStressChange(Number(e.target.value) / 100)}
            className="cafe-slider cafe-slider-terracotta"
          />
        </div>
      </div>
    </Card>
  );
};
