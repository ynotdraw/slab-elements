// "Open in StackBlitz" for an example: the files of a small Vite project that
// runs it, built from the same sources as the page, so the project can't
// drift from the example. A styled example's project has its styled
// elements' Lit files, as "Copy and own it" shows them, and imports the
// headless ones from the package. Its "As it ships" project imports only the
// package.

import { devDependencies, version } from '../../../package.json';
import hooks from '../scripts/example-hooks.ts?raw';
import examplesCss from '../styles/examples.css?raw';
import globalCss from '../styles/global.css?raw';
import { importPath, styledFiles } from './elements.ts';

export type Project = {
  description: string;
  files: Record<string, string>;
  title: string;
};

// The site's palette, from global.css, which the styled examples are
// rethemed to, as they are on the page.
const palette = [
  ...globalCss.matchAll(
    /^\s*(--(?:ink|paper|page|ember|ember-deep|muted)):\s*([^;]+);/gm,
  ),
]
  .map(([, name, value]) => `  ${name}: ${value};`)
  .join('\n');

const fonts =
  'https://fonts.googleapis.com/css2?family=IBM+Plex+Mono:wght@400;500;600&family=IBM+Plex+Sans:wght@400..600&family=Zilla+Slab:wght@400;500;600;700&display=swap';

const css = `/* The docs site's palette and fonts, which the styled examples use. */
:root {
${palette}
  --font-body: 'IBM Plex Sans', system-ui, sans-serif;
  --font-display: 'Zilla Slab', rockwell, 'Roboto Slab', serif;
  --font-mono: 'IBM Plex Mono', ui-monospace, monospace;
  --slab-styled-paper: var(--paper);
  --slab-styled-chalk: var(--page);
  color-scheme: light dark;
}

* {
  box-sizing: border-box;
}

body {
  background-color: var(--page);
  color: var(--ink);
  font-family: var(--font-display);
  line-height: 1.5;
  margin: 0;
  padding: 2rem;
}

${examplesCss.replace(/^\/\*[\s\S]*?\*\/\n\n/, '')}`;

const tsconfig = `{
  "compilerOptions": {
    "experimentalDecorators": true,
    "module": "esnext",
    "moduleResolution": "bundler",
    "target": "es2022",
    "useDefineForClassFields": false
  }
}
`;

// What the example does beyond its markup: its buttons, its Tables'
// sorting, and its indeterminate Checkboxes.
const usesHooks = (markup: string) =>
  /\bdata-(?:announce|indeterminate|open|show|show-modal)\b|<slab-(?:styled-)?table\b/.test(
    markup,
  );

const indent = (markup: string, spaces: number) =>
  markup
    .trim()
    .split('\n')
    .map((line) => (line ? `${' '.repeat(spaces)}${line}` : line))
    .join('\n');

function page({
  head,
  markup,
  title,
}: {
  head: string[];
  markup: string;
  title: string;
}) {
  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>${title}</title>
${head.map((line) => `    ${line}`).join('\n')}
    <script type="module" src="./main.ts"></script>
  </head>
  <body>
${indent(markup, 4)}
  </body>
</html>
`;
}

function main(imports: string[], markup: string) {
  const lines = [...new Set(imports)].map((path) => `import '${path}';`);

  if (usesHooks(markup)) {
    lines.push(
      "import { listen, setIndeterminate } from './hooks.js';",
      '',
      'listen();',
      'setIndeterminate();',
    );
  }

  return `${lines.join('\n')}\n`;
}

function packageJson(name: string) {
  return `${JSON.stringify(
    {
      name,
      private: true,
      type: 'module',
      scripts: { dev: 'vite' },
      dependencies: {
        lit: devDependencies.lit,
        'slab-elements': `^${version}`,
      },
      // Vite 7, whose esbuild has long run in StackBlitz's WebContainers.
      devDependencies: { vite: '^7.3.8' },
    },
    null,
    2,
  )}\n`;
}

const tagsIn = (markup: string) => [
  ...new Set([...markup.matchAll(/<(slab-[a-z-]+)/g)].map(([, tag]) => tag!)),
];

/**
 * The project for a styled example: its markup, the styled elements' Lit
 * files, and the headless elements from the package.
 */
export function styledProject(
  id: string,
  title: string,
  markup: string,
): Project {
  const tags = tagsIn(markup);
  const styled = tags
    .filter((tag) => tag.startsWith('slab-styled-'))
    .map((tag) => tag.replace('slab-styled-', 'slab-'));
  const headless = tags.filter((tag) => !tag.startsWith('slab-styled-'));
  const files = styledFiles(styled);
  const imports = [
    ...styled.map((tag) => {
      const file = importPath(tag).replace('slab-elements/', './styled/');

      if (
        !files.some(
          ({ name }) => `./styled/${name}` === file.replace(/\.js$/, '.ts'),
        )
      ) {
        throw new Error(
          `"${tag.replace('slab-', 'slab-styled-')}" has no file in src/styled.`,
        );
      }

      return file;
    }),
    ...headless.map((tag) => importPath(tag)),
  ];

  return {
    description: `Slab's ${title}, styled, from slab-elements.dev`,
    files: {
      'examples.css': css,
      ...(usesHooks(markup) ? { 'hooks.ts': hooks } : {}),
      'index.html': page({
        head: [
          '<link rel="preconnect" href="https://fonts.googleapis.com" />',
          '<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />',
          `<link rel="stylesheet" href="${fonts.replaceAll('&', '&amp;')}" />`,
          '<link rel="stylesheet" href="./examples.css" />',
        ],
        markup,
        title: `${title} · Slab`,
      }),
      'main.ts': main(imports, markup),
      'package.json': packageJson(`slab-${id}-styled`),
      ...Object.fromEntries(
        files.map(({ code, name }) => [`styled/${name}`, code]),
      ),
      'tsconfig.json': tsconfig,
    },
    title: `Slab ${title}, styled`,
  };
}

/** The project for an example as it ships: its markup and the package. */
export function headlessProject(
  id: string,
  title: string,
  markup: string,
): Project {
  return {
    description: `Slab's ${title}, as it ships, from slab-elements.dev`,
    files: {
      ...(usesHooks(markup) ? { 'hooks.ts': hooks } : {}),
      'index.html': page({ head: [], markup, title: `${title} · Slab` }),
      'main.ts': main(tagsIn(markup).map(importPath), markup),
      'package.json': packageJson(`slab-${id}`),
    },
    title: `Slab ${title}, as it ships`,
  };
}
