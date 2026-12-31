import { readFile, readdir, rm, writeFile } from 'node:fs/promises';
import { gzipSync } from 'node:zlib';
import { build, type Rollup } from 'vite';
import { expect, test } from '../playwright/test.js';

// Each element on its own, bundled and minified the way an app would ship
// it, and gzipped. Lit isn't counted, since it's a peer dependency an app
// has anyway. A budget rather than exact sizes, so a small change doesn't
// fail it, but a big one, such as a dependency pulled in by mistake, does.
//
// Raise a budget on purpose, in the same pull request as what needs it.
const budget = {
  // Combobox, the largest, was about 15 KB when this was written, and about
  // 17 KB once each element carried only its own English strings. Raised to
  // 18.5 KB when icon slots for its built-in buttons took it just past 18 KB.
  // Lowered to 16 KB when comments and indentation were taken out of templates,
  // which left the largest, Data Grid, just under 15 KB.
  element: 16_000,

  // Every element together, sharing what they share. About 89 KB for 79
  // elements when this was written, so a new element may need it raised.
  // Raised to 105 KB when the format helpers left about 100 KB and popup
  // `align` and `offset` added about half a kilobyte across nine elements.
  // Raised to 110 KB when Autocomplete took it to about 107 KB.
  // Raised to 115 KB when Scroll Area took it just past 110 KB.
  // Raised to 120 KB when a virtual Table waiting for its rows' definitions
  // took it just past 115 KB.
  // Raised to 125 KB when Signature Pad took it just past 120 KB.
  // Raised to 130 KB when Floating Panel took it to about 126.6 KB.
  // Raised to 135 KB when QR Code, about 3.5 KB with its encoder, took it to
  // about 132 KB.
  // Raised to 140 KB when Image Crop took it to about 136 KB.
  // Raised to 145 KB when Token Field took it just past 140 KB.
  // Raised to 150 KB when Wizard took it to about 146.5 KB.
  // Raised to 155 KB when Month Field and Week Field took it just past
  // 150 KB.
  // Raised to 165 KB when Lightbox took it to about 163 KB.
  // Raised to 170 KB when Media Controls took it just past 165 KB.
  // Raised to 175 KB when links and loading in Menu took it just past 170 KB.
  // Lowered to 145 KB when comments and indentation were taken out of
  // templates, which left about 140 KB.
  total: 145_000,
};

const directory = new URL('../../dist/', import.meta.url);

async function size(entry: string) {
  // An app build rather than library mode, which leaves whitespace in.
  const result = await build({
    build: {
      minify: 'esbuild',
      modulePreload: false,
      rollupOptions: {
        external: [/^lit($|\/)/, /^@lit\//],
        input: entry,
        preserveEntrySignatures: 'strict',
      },
      write: false,
    },
    configFile: false,
    logLevel: 'silent',
  });

  const [output] = Array.isArray(result) ? result : [result];

  const code = (output as Rollup.RollupOutput).output
    .filter((chunk) => chunk.type === 'chunk')
    .map((chunk) => chunk.code)
    .join('');

  return gzipSync(code, { level: 9 }).byteLength;
}

test(
  'keeps each element and every element together within budget',
  { tag: '@miscellaneous' },
  async () => {
    const files = await readdir(directory);

    const elements = files.filter((file) => {
      return (
        file.endsWith('.js') &&
        !file.includes('.test.') &&
        !file.includes('.stories.') &&
        !file.includes('.styles.') &&
        !['ember.js', 'jsx.js', 'react.js', 'svelte.js', 'vue.js'].includes(
          file,
        )
      );
    });

    expect(elements.length).toBeGreaterThan(0);

    const sizes = new Map<string, number>();

    for (const element of elements) {
      sizes.set(element, await size(new URL(element, directory).pathname));
    }

    const oversized = [...sizes].filter(([, bytes]) => bytes > budget.element);

    expect(oversized).toStrictEqual([]);

    const all = new URL('all.js', directory);

    await writeFile(
      all,
      elements.map((element) => `import './${element}';`).join('\n'),
    );

    try {
      expect(await size(all.pathname)).toBeLessThanOrEqual(budget.total);
    } finally {
      await rm(all);
    }
  },
);

// The Playwright testing helpers are for an app's tests, in Node.js, and
// must never be imported by an element, or every app would ship them.
test(
  'keeps the testing helpers out of every element',
  { tag: '@miscellaneous' },
  async () => {
    const files = await readdir(directory);

    const modules = files.filter((file) => {
      return (
        file.endsWith('.js') &&
        !file.includes('.test.') &&
        !file.includes('.stories.')
      );
    });

    const sources = await Promise.all(
      modules.map((file) => readFile(new URL(file, directory), 'utf8')),
    );

    const importers = modules.filter((_, index) => {
      return sources[index]?.includes('testing/');
    });

    expect(importers).toStrictEqual([]);
  },
);
