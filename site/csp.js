// Finishes the Content-Security-Policy in `public/_headers` once the site is
// built. Its `script-src` allows the site's own files, and each inline script
// only by a hash of its text, so a script injected into a page can't run. The
// hashes are of the scripts in the built pages, so they're never stale: change
// an inline script and the next build allows the new one.
//
// One policy covers every page, and is a header rather than a `<meta>`,
// because `<ClientRouter />` swaps pages in place, so the policy of the first
// page a visitor opens is the one every later page runs under. That's also why
// this isn't Astro's own `security.csp`, which writes a `<meta>` per page, and
// hashes styles too, which would block the inline `style` attributes that
// highlighted code is drawn with.

import { createHash } from 'node:crypto';
import { readdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parse } from 'node-html-parser';

// The types a browser runs. Anything else, like JSON-LD's
// `application/ld+json`, is data, which a CSP doesn't block.
const runnable = new Set(['', 'module', 'text/javascript']);

async function pages(directory) {
  const found = [];

  for (const entry of await readdir(directory, { withFileTypes: true })) {
    const file = path.join(directory, entry.name);

    if (entry.isDirectory()) {
      found.push(...(await pages(file)));
    } else if (entry.name.endsWith('.html')) {
      found.push(file);
    }
  }

  return found;
}

async function hashes(dist) {
  const found = new Set();

  for (const file of await pages(dist)) {
    const document = parse(await readFile(file, 'utf8'), {
      blockTextElements: { script: true, style: true, pre: true },
    });

    for (const script of document.querySelectorAll('script')) {
      const type = (script.getAttribute('type') ?? '').trim().toLowerCase();

      if (script.hasAttribute('src') || !runnable.has(type)) continue;

      // `<ClientRouter />` follows an inline module with a `data:` script, to
      // know when it's run, which `script-src` blocks, so a page swapped in
      // could finish before its modules run. astro.config.mjs keeps Astro's
      // scripts out of the page, so there are none.
      if (type === 'module') {
        throw new Error(
          `${path.relative(dist, file)} has an inline module script, which <ClientRouter /> can't run under the Content-Security-Policy. Make it an external file.`,
        );
      }

      const digest = createHash('sha256')
        .update(script.rawText)
        .digest('base64');
      found.add(`'sha256-${digest}'`);
    }
  }

  return [...found].sort();
}

export default function csp() {
  return {
    name: 'slab-csp',
    hooks: {
      'astro:build:done': async ({ dir, logger }) => {
        const dist = fileURLToPath(dir);
        const headers = path.join(dist, '_headers');
        const allowed = await hashes(dist);
        const before = await readFile(headers, 'utf8');
        const after = before.replace(
          /(Content-Security-Policy:[^\n]*script-src 'self')/,
          `$1 ${allowed.join(' ')}`,
        );

        if (after === before && allowed.length > 0) {
          throw new Error(
            "_headers has no Content-Security-Policy with `script-src 'self'` to add the inline scripts' hashes to.",
          );
        }

        await writeFile(headers, after);
        logger.info(
          `Allowed ${allowed.length} inline script${allowed.length === 1 ? '' : 's'} in the Content-Security-Policy.`,
        );
      },
    },
  };
}
