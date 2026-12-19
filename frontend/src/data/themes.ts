import type { CafeThemeId, RadioStation } from '../types';

export interface CafeThemeMeta {
  id: CafeThemeId;
  name: string;
  tagline: string;
  swatches: [string, string, string, string];
  windowHint: string;
}

export const CAFE_THEMES: CafeThemeMeta[] = [
  {
    id: 'morning-latte',
    name: 'Morning Latte',
    tagline: 'Sunlit parchment & toasted espresso',
    swatches: ['#F4EBD9', '#FFFDF8', '#4A7C59', '#D97736'],
    windowHint: 'Warm morning sunlight through the cafe glass',
  },
  {
    id: 'rainy-matcha',
    name: 'Rainy Matcha',
    tagline: 'Misty garden rain & whisked matcha',
    swatches: ['#DCE6DA', '#F6FAF4', '#4A7C59', '#D97736'],
    windowHint: 'Soft drizzle tapping on the greenhouse pane',
  },
  {
    id: 'midnight-espresso',
    name: 'Midnight Espresso',
    tagline: 'Late-night roast & warm brass lamp',
    swatches: ['#1D1613', '#2B211C', '#5C986E', '#E08243'],
    windowHint: 'Starry sky outside a quiet midnight counter',
  },
];

/**
 * The only station left: the generated cafe/rain loops were retired once the
 * Spotify catalogue landed. This one marks the bandit's silence_mode arm.
 */
export const QUIET_STATION: RadioStation = {
  id: 'silence_mode',
  name: 'Quiet Corner Silence',
  subtitle: 'Zero audio for calm breathing',
  bpmLabel: 'MUTE',
  toneHz: 0,
};
