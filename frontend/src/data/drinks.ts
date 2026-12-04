import type { DrinkOption } from '../types';

export const DRINK_MENU: DrinkOption[] = [
  {
    id: 'pour_over',
    name: 'Pour-Over Coffee',
    subtitle: 'Hand-dripped single origin',
    hasCaffeine: true,
    caffeineMg: 95,
    moodNote: 'Warm alertness for sustained analytical focus.',
  },
  {
    id: 'matcha_latte',
    name: 'Oat Matcha Latte',
    subtitle: 'Whisked Uji matcha',
    hasCaffeine: true,
    caffeineMg: 70,
    moodNote: 'Calm, steady clarity with L-theanine balance.',
  },
  {
    id: 'hojicha_tea',
    name: 'Roasted Hojicha',
    subtitle: 'Toasty, low-caffeine green tea',
    hasCaffeine: true,
    caffeineMg: 35,
    moodNote: 'Gentle cozy lift without afternoon jitters.',
  },
  {
    id: 'chamomile_tea',
    name: 'Chamomile Herbal',
    subtitle: 'Warm honeyed blossoms',
    hasCaffeine: false,
    caffeineMg: 0,
    moodNote: 'Caffeine-free comfort to ease study anxiety.',
  },
  {
    id: 'infused_water',
    name: 'Citrus Still Water',
    subtitle: 'Cool glass with lemon peel',
    hasCaffeine: false,
    caffeineMg: 0,
    moodNote: 'Crisp hydration to keep mental fatigue away.',
  },
  {
    id: 'none',
    name: 'No Drink Yet',
    subtitle: 'Just an open notebook',
    hasCaffeine: false,
    caffeineMg: 0,
    moodNote: 'You can always pour a cup during your break.',
  },
];
