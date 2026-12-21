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

export interface ThemeOption {
  id: string;
  label: string;
  gif: string;
  scheme: 'light' | 'dark';
}

export const THEMES: ThemeOption[] = [
  { id: 'theme1', label: 'Coffee Shop', gif: '/assets/images/theme1.gif', scheme: 'light' },
  { id: 'theme2', label: 'City Night', gif: '/assets/images/theme2.gif', scheme: 'light' },
  { id: 'theme3', label: 'Midnight Espresso', gif: '/assets/images/theme3.gif', scheme: 'dark' },
  { id: 'theme4', label: 'Matcha Studio', gif: '/assets/images/theme4.gif', scheme: 'dark' },
  { id: 'theme5', label: 'Caramel Latte', gif: '/assets/images/theme5.gif', scheme: 'dark' },
  { id: 'theme6', label: 'Sakura Cafe', gif: '/assets/images/theme6.gif', scheme: 'dark' },
  { id: 'theme7', label: 'Rainy Window', gif: '/assets/images/theme7.gif', scheme: 'dark' },
  { id: 'theme8', label: 'Roastery Brick', gif: '/assets/images/theme8.gif', scheme: 'dark' },
  { id: 'theme9', label: 'Vintage Cream', gif: '/assets/images/theme9.gif', scheme: 'dark' },
  { id: 'theme10', label: 'Midnight Roast', gif: '/assets/images/theme10.gif', scheme: 'dark' },
  { id: 'theme11', label: 'Japanese Tea House', gif: '/assets/images/theme11.gif', scheme: 'dark' },
  { id: 'theme12', label: 'Train Countryside', gif: '/assets/images/theme12.gif', scheme: 'dark' },
  { id: 'theme13', label: 'Underwater Reef', gif: '/assets/images/theme13.gif', scheme: 'dark' },
  { id: 'theme14', label: 'Autumn Park', gif: '/assets/images/theme14.gif', scheme: 'dark' },
  { id: 'theme15', label: 'Desert Oasis Night', gif: '/assets/images/theme15.gif', scheme: 'dark' },
];

export function getThemeOption(themeId: string): ThemeOption {
  return THEMES.find((t) => t.id === themeId) ?? THEMES[0];
}

export function getUiPaletteForTheme(themeId: string): CafeThemeId {
  if (
    themeId === 'morning-latte' ||
    themeId === 'rainy-matcha' ||
    themeId === 'midnight-espresso'
  ) {
    return themeId;
  }
  const theme = getThemeOption(themeId);
  return theme.scheme === 'dark' ? 'midnight-espresso' : 'morning-latte';
}
