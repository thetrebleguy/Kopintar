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

export const RADIO_STATIONS: RadioStation[] = [
  {
    id: 'moderate_lofi',
    name: 'Warm Cafe Lo-Fi',
    subtitle: 'Soft vinyl crackle & dusty rhodes',
    bpmLabel: '74 BPM',
    toneHz: 220,
  },
  {
    id: 'deep_focus_ambient',
    name: 'Deep Focus Ambient',
    subtitle: 'Airy pad drones for heavy logic',
    bpmLabel: '60 BPM',
    toneHz: 174,
  },
  {
    id: 'energetic_instrumental',
    name: 'Matcha Morning Beats',
    subtitle: 'Crisp acoustic pluck & gentle bounce',
    bpmLabel: '92 BPM',
    toneHz: 261.6,
  },
  {
    id: 'vinyl_rain',
    name: 'Rainy Window Pane',
    subtitle: 'Steady cafe rain & distant cups',
    bpmLabel: 'AMBIENT',
    toneHz: 146.8,
  },
  {
    id: 'silence_mode',
    name: 'Quiet Corner Silence',
    subtitle: 'Zero audio for calm breathing',
    bpmLabel: 'MUTE',
    toneHz: 0,
  },
];
