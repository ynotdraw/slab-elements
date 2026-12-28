import { execFile } from 'node:child_process';
import { readdir } from 'node:fs/promises';
import { promisify } from 'node:util';
import { expect, test } from '../playwright/test.js';

// Frameworks that render on a server, such as Next.js, Astro and SvelteKit,
// import a page's modules there even when the elements only render in the
// browser. So nothing at a module's top level can need `window`, `document`
// or `location`, which a server doesn't have. Lit brings stand-ins for
// `HTMLElement` and `customElements` there.
//
// It imports the compiled elements from `./dist`, the way a consumer does,
// so it runs in Node.js with the lint rules' tests, after `tsc`, rather than
// in a browser.
test(
  'imports every element in Node.js, where there is no `window`',
  { tag: '@miscellaneous' },
  async () => {
    expect('window' in globalThis).toBe(false);

    const directory = new URL('../../dist/', import.meta.url);

    const files = await readdir(directory);

    const modules = files.filter((file) => {
      return (
        file.endsWith('.js') &&
        !file.includes('.test.') &&
        !file.includes('.stories.') &&
        !file.includes('.styles.')
      );
    });

    expect(modules.length).toBeGreaterThan(0);

    for (const module of modules) {
      await expect(
        import(new URL(module, directory).href),
        module,
      ).resolves.toBeDefined();
    }
  },
);

test(
  'registers strings in Node.js, where there are no elements to tell',
  { tag: '@miscellaneous' },
  async () => {
    const directory = new URL('../../dist/', import.meta.url);

    const { registerStrings } = (await import(
      new URL('strings.js', directory).href
    )) as typeof import('../strings.js');

    expect(() => {
      registerStrings('fr', { alertDismiss: 'Fermer' });
    }).not.toThrow();
  },
);

// Some servers, such as those at the edge, resolve packages as a browser does.
test(
  'registers strings on a server that resolves the browser build of Lit',
  { tag: '@miscellaneous' },
  async () => {
    const { href } = new URL('../../dist/strings.js', import.meta.url);

    await expect(
      promisify(execFile)(process.execPath, [
        '--conditions=browser',
        '--input-type=module',
        '--eval',
        `const { registerStrings } = await import(${JSON.stringify(href)});
        registerStrings('fr', { alertDismiss: 'Fermer' });`,
      ]),
    ).resolves.toBeDefined();
  },
);
