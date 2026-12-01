// The site's search: a Slab Command Palette over every page and section, and
// every row of the components' API tables. It's
// all loaded the first time the search is opened, the elements and the index
// both, so a page that's never searched doesn't pay for it.

import { navigate } from 'astro:transitions/client';
import type CommandPalette from '../../../src/command-palette.ts';
import type Option from '../../../src/option.ts';
import type { SearchEntry } from '../pages/search.json.ts';

const base = import.meta.env.BASE_URL;

let building: Promise<CommandPalette> | undefined;
let entries: Promise<SearchEntry[]> | undefined;

// The most matches shown at once. There are more than a thousand entries,
// with every attribute, part and event in them, and a list that long is slow
// to draw and no use to read, so it's the best of them, and typing more
// narrows them down.
const limit = 50;

// What an entry matches on, lowercased once rather than on every keystroke.
// A row of the API has its element's name too, without "slab-", so "dialog
// showmodal" finds Dialog's `showModal()` ahead of Alert Dialog's.
type Haystack = { element?: string; text: string; title: string };

/**
 * How well an entry matches what's been typed, lower being better, or
 * Infinity when it doesn't. Every word typed has to be somewhere in it, and
 * one in the title counts for more than one in the rest.
 */
const score = (haystack: Haystack, words: string[]) => {
  // A page whose title matches as well comes before a row of the API, so
  // "toggle" finds Toggle Button ahead of every "toggle" event.
  let total = haystack.element === undefined ? 0 : 2;

  for (const word of words) {
    if (haystack.title === word) {
      total += 0;
    } else if (haystack.title.startsWith(word)) {
      total += 1;
    } else if (haystack.title.includes(` ${word}`)) {
      total += 2;
    } else if (haystack.title.includes(word)) {
      total += 3;
    } else if (haystack.element === word) {
      total += 4;
    } else if (haystack.text.includes(word)) {
      total += 10;
    } else {
      return Infinity;
    }
  }

  return total;
};

const build = async () => {
  // Imported for their registration alone, which a plain `import` would lose,
  // since `src` isn't in the package's side effects.
  const [results] = await Promise.all([
    (entries ??= fetch(`${base}search.json`).then(
      (response) => response.json() as Promise<SearchEntry[]>,
    )),
    import('../../../src/command-palette.ts'),
    import('../../../src/option.ts'),
  ]);

  const palette = document.createElement('slab-command-palette');

  palette.className = 'search';
  palette.id = 'search';
  palette.label = 'Search';
  palette.hideLabel = true;
  palette.placeholder = 'Search the docs';
  palette.setAttribute('closedby', 'any');

  const haystacks = results.map(({ api, kind, text, title }) => ({
    element: api ? kind.split(' ')[0]!.replace(/^slab-/, '') : undefined,
    text: `${kind} ${text}`.toLowerCase(),
    title: title.toLowerCase(),
  }));

  // Each entry's Option, made the first time it's shown rather than all of
  // them up front.
  const options = new Map<number, Option>();

  const optionAt = (index: number) => {
    let option = options.get(index);

    if (!option) {
      const { href, kind, title } = results[index]!;
      const where = document.createElement('small');

      option = document.createElement('slab-option');
      option.value = href;
      where.textContent = kind;
      option.append(title, ' ', where);
      options.set(index, option);
    }

    return option;
  };

  const empty = document.createElement('span');

  empty.slot = 'empty';
  empty.textContent = 'Nothing matches.';

  // Before anything's typed, every page and section, in order. The API's rows
  // wait for something to match.
  const pages = results.flatMap(({ api }, index) =>
    api ? [] : [optionAt(index)],
  );

  palette.append(...pages, empty);

  // The Options in the palette are only ever the ones that match, so it has
  // nothing left to filter.
  palette.filter = () => true;

  // The best matches first: the Options are put in order of how well they
  // match, and the first one becomes the active one, which Enter chooses.
  // What's typed is in `query` by the time "input" gets here.
  palette.addEventListener('input', () => {
    const words = palette.query.toLowerCase().split(/\s+/).filter(Boolean);

    const matches =
      words.length === 0
        ? pages
        : haystacks
            .map((haystack, index) => ({
              index,
              score: score(haystack, words),
            }))
            .filter(({ score }) => score < Infinity)
            .toSorted((a, b) => a.score - b.score || a.index - b.index)
            .slice(0, limit)
            .map(({ index }) => optionAt(index));

    palette.replaceChildren(...matches, empty);

    void palette.updateComplete.then(() => {
      palette.activeOption = matches[0] ?? null;
    });
  });

  palette.addEventListener('close', () => {
    const href = palette.returnValue;

    palette.remove();

    if (href) {
      void navigate(`${base}${href}`);
    }
  });

  document.body.append(palette);

  return palette;
};

/** Opens the search, building it first if this page doesn't have it yet. */
export async function open() {
  // One build at a time, however many times it's asked for while it loads.
  building ??= build().finally(() => {
    building = undefined;
  });

  const palette =
    document.querySelector<CommandPalette>('#search') ?? (await building);

  if (!palette.open) {
    palette.showModal();
  }
}
