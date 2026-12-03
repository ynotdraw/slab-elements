import { defineConfig, fontProviders } from 'astro/config';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import codeTheme from './src/lib/code-theme.ts';
import csp from './csp.js';

// The package's `sideEffects` names its registering modules in `dist`, so the
// same modules in the repository's `src`, which the site imports, look free of
// side effects to the bundler, and their `customElement()` calls are dropped.
// This marks them as having side effects, so importing one registers its tag.
const repository = fileURLToPath(new URL('..', import.meta.url));

const registering = new Set(
  JSON.parse(readFileSync(`${repository}package.json`, 'utf8')).sideEffects.map(
    (path) =>
      `${repository}${path.replace(/^\.\/dist\//, 'src/').replace(/\.js$/, '.ts')}`,
  ),
);

const registeringModules = {
  name: 'slab-registering-modules',
  transform(code, id) {
    return registering.has(id.split('?')[0])
      ? { code, map: null, moduleSideEffects: true }
      : null;
  },
};

// The site is static, served from the root of slab-elements.dev. `site` makes
// llms.txt's links, the canonical links and the sitemap absolute. Every
// internal link goes through `import.meta.env.BASE_URL`, so a `base` is the
// only change a subpath would need.
export default defineConfig({
  site: 'https://slab-elements.dev',

  // Off, because it drops the space at a line break beside an inline element,
  // "wraps\n<code>" becoming "wraps<code>", wherever prose wraps in a template.
  compressHTML: false,

  // The fonts are served from the site, so the first paint doesn't wait on
  // another origin. They're the Latin subsets from Google Fonts, under the
  // licenses beside them in src/fonts. Astro gives each family a fallback
  // face too, a local font resized to its metrics, so text set before the
  // font arrives takes the same space, and nothing moves when it swaps in.
  fonts: [
    {
      provider: fontProviders.local(),
      name: 'Zilla Slab',
      cssVariable: '--font-display',
      fallbacks: ['georgia', 'serif'],
      options: {
        variants: [400, 500, 600, 700].map((weight) => ({
          weight,
          style: 'normal',
          src: [`./src/fonts/zilla-slab-${weight}.woff2`],
        })),
      },
    },
    // The styled components' body text, so it's only in the live examples.
    {
      provider: fontProviders.local(),
      name: 'IBM Plex Sans',
      cssVariable: '--font-body',
      fallbacks: ['system-ui', 'sans-serif'],
      options: {
        variants: [
          {
            weight: '400 600',
            style: 'normal',
            src: ['./src/fonts/ibm-plex-sans.woff2'],
          },
        ],
      },
    },
    {
      provider: fontProviders.local(),
      name: 'IBM Plex Mono',
      cssVariable: '--font-mono',
      fallbacks: ['ui-monospace', 'monospace'],
      options: {
        variants: [400, 500, 600].map((weight) => ({
          weight,
          style: 'normal',
          src: [`./src/fonts/ibm-plex-mono-${weight}.woff2`],
        })),
      },
    },
  ],

  // Code in a page's prose is highlighted like the rest of the site's.
  markdown: {
    shikiConfig: { theme: codeTheme },
  },

  // Adds the hashes of the pages' inline scripts to the Content-Security-Policy
  // in public/_headers.
  integrations: [csp()],

  vite: {
    build: {
      // Astro writes a small script into the page itself, where the
      // Content-Security-Policy would need its hash, and where
      // `<ClientRouter />` can't tell when it's run. This keeps every script
      // in a file of its own. Other assets get Vite's usual 4 KB limit.
      assetsInlineLimit: (file) => (file.endsWith('.js') ? false : undefined),
    },
    plugins: [registeringModules],
    server: {
      // The live examples import Slab's styled components from the repository's
      // `src`, outside this package.
      fs: {
        allow: ['..'],
      },
    },
  },
});
