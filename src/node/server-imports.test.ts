import { readdir } from 'node:fs/promises';
import { html, render } from '@lit-labs/ssr';
import { collectResult } from '@lit-labs/ssr/lib/render-result.js';
import { html as staticHtml, unsafeStatic } from 'lit/static-html.js';
import { basename, elements } from '../build/components.js';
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
  'registers strings in Node.js, for an element with its own `lang`',
  { tag: '@miscellaneous' },
  async () => {
    const directory = new URL('../../dist/', import.meta.url);

    const { registerStrings } = (await import(
      new URL('strings.js', directory).href
    )) as typeof import('../strings.js');

    registerStrings('fr', { alertDismiss: 'Fermer' });

    await import(new URL('alert.js', directory).href);

    const page = await collectResult(
      render(html`<slab-alert dismissible lang="fr"></slab-alert>`),
    );

    expect(page).toContain('aria-label="Fermer"');
  },
);

// A docs page's usage has only a few of an element's attributes, and one that
// throws fails the whole page's render. Each is tried with a few values, and
// empty in a pair with each other one, since some only matter together, such
// as `required` and `custom-validity`.
test(
  'renders every element in Node.js with each of its attributes',
  { tag: '@miscellaneous' },
  async () => {
    const directory = new URL('../../dist/', import.meta.url);
    const failures: string[] = [];

    for (const [tag, { declaration, path }] of elements) {
      await import(new URL(`${basename(path)}.js`, directory).href);

      const names = (declaration.attributes ?? []).map(({ name }) => name);

      const markups = names
        .flatMap((name, index) => [
          `${name}="1"`,
          `${name}="2026-01-02"`,
          ...names.slice(index).map((other) => `${name}="" ${other}=""`),
        ])
        .map((attributes) => `<${tag} ${attributes}></${tag}>`);

      for (const markup of markups) {
        try {
          await collectResult(render(staticHtml`${unsafeStatic(markup)}`));
        } catch (error) {
          // A value `Intl` doesn't take, which throws in a browser too.
          // eslint-disable-next-line playwright/no-conditional-in-test
          if (!(error instanceof RangeError)) {
            failures.push(`${markup}: ${String(error)}`);
          }
        }
      }
    }

    expect(failures).toStrictEqual([]);
  },
);
