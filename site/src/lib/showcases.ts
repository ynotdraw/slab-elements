// The showcase: the same headless elements under completely different
// designs, each a page of its own. Every theme is one stylesheet in
// `src/showcase`, written from outside the elements with `::part()` and
// `:state()`, which is all a consumer has. No subclass, no tokens.

export type Showcase = {
  // The tags the page uses, as its facts list them.
  elements: string[];
  // What the page's script does, when it does more than open the dialog and
  // show the toast.
  script?: string;
  slug: 'cyberpunk' | 'finance' | 'music' | 'recipe' | 'rpg' | 'studio';
  summary: string;
  title: string;
};

export const showcases: Showcase[] = [
  {
    elements: [
      'slab-tabs',
      'slab-select',
      'slab-range-slider',
      'slab-toggle-group',
      'slab-progress',
      'slab-switch',
      'slab-checkbox',
      'slab-combobox',
      'slab-pin-input',
      'slab-tooltip',
      'slab-dialog',
      'slab-toast',
    ],
    slug: 'cyberpunk',
    summary:
      'A netrunner’s console: neon on black, clipped corners, glow and scanlines.',
    title: 'Cyberpunk',
  },
  {
    elements: [
      'slab-select',
      'slab-toggle-group',
      'slab-tabs',
      'slab-table',
      'slab-pagination',
      'slab-combobox',
      'slab-number',
      'slab-radio-group',
      'slab-date-picker',
      'slab-switch',
      'slab-checkbox',
      'slab-dialog',
      'slab-toast',
    ],
    slug: 'finance',
    summary:
      'A brokerage dashboard: quiet navy, hairline rules and tabular numbers.',
    title: 'Finance',
  },
  {
    elements: [
      'slab-steps',
      'slab-radio-group',
      'slab-calendar',
      'slab-toggle-group',
      'slab-text-field',
      'slab-checkbox',
      'slab-rating',
      'slab-accordion',
      'slab-disclosure',
      'slab-tooltip',
      'slab-toast',
    ],
    slug: 'studio',
    summary:
      'A pottery studio’s booking page: soft clay colors, round corners and room to breathe.',
    title: 'Studio',
  },
  {
    elements: [
      'slab-menu',
      'slab-listbox',
      'slab-progress',
      'slab-meter',
      'slab-steps',
      'slab-hover-card',
      'slab-alert-dialog',
      'slab-dialog',
      'slab-tabs',
      'slab-select',
      'slab-slider',
      'slab-radio-group',
      'slab-switch',
      'slab-checkbox',
      'slab-toast',
    ],
    script:
      'The page’s script is the game: it takes turns, works out damage, and moves focus to the command Menu when it’s your move.',
    slug: 'rpg',
    summary:
      'A playable, turn-based battle from an original retro RPG: gradient-blue windows, a Menu of commands, HP bars and a boss at the end.',
    title: 'Retro RPG',
  },
  {
    elements: [
      'slab-number',
      'slab-toggle-group',
      'slab-checkbox',
      'slab-timer',
      'slab-rating',
      'slab-drawer',
      'slab-textarea',
      'slab-toast',
    ],
    script:
      'The page’s script scales the ingredients to the servings, swaps them for the diets you pick, plays and pauses each step’s Timer, and turns the reviews Drawer into a bottom sheet on a phone.',
    slug: 'recipe',
    summary:
      'A recipe app: tomato red on warm paper, ingredients that scale, a kitchen timer on every step and reviews in a bottom sheet.',
    title: 'Recipe',
  },
  {
    elements: [
      'slab-marquee',
      'slab-slider',
      'slab-toggle-button',
      'slab-sortable-list',
      'slab-floating-panel',
    ],
    script:
      'The page’s script is the player. It plays nothing you can hear, but it keeps time, moves the Sliders along, and goes on to the next song in whatever order the queue has been dragged into.',
    slug: 'music',
    summary:
      'A late-night music player: a frosted queue you can drag into order, a record that turns, and a mini player that floats over the page.',
    title: 'Music',
  },
];

// How many themes there are, as a word, for copy that counts them.
export const showcaseCount =
  ['one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine'][
    showcases.length - 1
  ] ?? String(showcases.length);
