// Registers the elements a page uses, and only those, by loading each one's
// module from the repository when its tag is on the page: a styled one from
// `src/styled`, and a headless one, for "As it ships", from `src`.
// "tree.item.ts" defines `slab-tree-item`, so a module's tag is its file name
// with its dots made dashes.

import { listen, setIndeterminate } from './example-hooks.ts';

const styled = import.meta.glob([
  '../../../src/styled/*.ts',
  '!../../../src/styled/*.styles.ts',
]);

const headless = import.meta.glob([
  '../../../src/*.ts',
  '!../../../src/*.stories.ts',
  '!../../../src/*.styles.ts',
  '!../../../src/*.test.*.ts',
]);

const tagFor = (prefix: string, path: string) =>
  `${prefix}${path
    .split('/')
    .at(-1)!
    .replace(/\.ts$/, '')
    .replaceAll('.', '-')}`;

const loaders = new Map([
  ...Object.entries(styled).map(
    ([path, load]) => [tagFor('slab-styled-', path), load] as const,
  ),
  ...Object.entries(headless).map(
    ([path, load]) => [tagFor('slab-', path), load] as const,
  ),
]);

// On every page, since navigation swaps in the next without reloading this
// module. Each page brings its own elements, and those already registered
// are defined as soon as they're on it.
document.addEventListener('astro:page-load', () => {
  setIndeterminate();

  // `isDateUnavailable` is a function, so markup can't set it either. The
  // examples' Calendars and pickers ask for one with `data-unavailable`,
  // a list of "weekends" and the "yyyy-mm-dd" days that are booked.
  for (const element of document.querySelectorAll<
    HTMLElement & { isDateUnavailable?: (date: string) => boolean }
  >('[data-unavailable]')) {
    const unavailable = new Set(element.dataset.unavailable?.split(/\s+/));

    element.isDateUnavailable = (date) => {
      const day = new Date(date).getUTCDay();

      return (
        unavailable.has(date) ||
        (unavailable.has('weekends') && (day === 0 || day === 6))
      );
    };
  }

  const tags = new Set(
    [...document.querySelectorAll(':not(:defined)')].map(
      (element) => element.localName,
    ),
  );

  void Promise.all([...tags].map((tag) => loaders.get(tag)?.()));
});

listen();
