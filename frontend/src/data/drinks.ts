import type { DrinkOption } from '../types';

export const DRINK_MENU: DrinkOption[] = [
  {
    id: 'coffee',
    name: 'Coffee',
    subtitle: 'Rich espresso or pour-over',
    hasCaffeine: true,
    caffeineMg: 95,
    moodNote: 'Strong alertness for sustained analytical work.',
  },
  {
    id: 'matcha',
    name: 'Matcha',
    subtitle: 'Whisked green tea clarity',
    hasCaffeine: true,
    caffeineMg: 70,
    moodNote: 'Calm, steady focus with L-theanine balance.',
  },
  {
    id: 'tea',
    name: 'Tea',
    subtitle: 'Warm brewed tea',
    hasCaffeine: true,
    caffeineMg: 40,
    moodNote: 'Gentle lift without afternoon jitters.',
  },
  {
    id: 'mineral_water',
    name: 'Mineral Water',
    subtitle: 'Crisp zero-caffeine hydration',
    hasCaffeine: false,
    caffeineMg: 0,
    moodNote: 'Clean hydration to keep mental fatigue away.',
  },
  {
    id: 'no_drink',
    name: 'No Drink',
    subtitle: 'Just an open desk',
    hasCaffeine: false,
    caffeineMg: 0,
    moodNote: 'You can always grab a cup during your break.',
  },
];
