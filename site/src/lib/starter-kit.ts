// The starter kit: every styled example in `src/styled`, as files to download
// and make your own, and the page that themes them. The files are built from
// the same sources as the examples on each component's page, so the kit
// can't drift from them.

import { version } from '../../../package.json';
import { styledModules, styledSource } from './elements.ts';
import { type Section } from './get-started.ts';
import { styledCss } from './outside-css.ts';
import { reachesIntoNative, tokensCss } from './styled-frameworks.ts';

export const title = 'Starter kit';

export const summary =
  "Every styled example on this site, in one download. Theme it with six colors and three fonts, then change whatever you like. It's yours.";

const site = 'https://slab-elements.dev/';
export const zipPath = 'starter-kit/slab-starter-kit.zip';
export const cssPath = 'starter-kit/slab-styled.css';

// "tabs.tab.ts" → "slab-tabs-tab"
const tagOf = (module: string) =>
  /@customElement\('([\w-]+)'\)/
    .exec(styledSource(module))![1]!
    .replace('slab-styled-', 'slab-');

const modules = styledModules();

const outside = modules.map((module) => ({
  css: styledCss(module, styledSource),
  module: module.replace(/\.ts$/, ''),
  tag: tagOf(module),
}));

/**
 * The elements whose styles reach into a native control's own
 * pseudo-elements, like a range input's thumb, which only their shadow root
 * can. They're in the Lit half of the kit but not the CSS half.
 */
export const insideOnly = outside
  .filter(({ css }) => reachesIntoNative(css))
  .map(({ tag }) => tag);

const css = outside.filter(({ css }) => !reachesIntoNative(css));

// The tokens, from `src/styled/tokens.styles.ts`, so the theme builder starts
// from what the components use.
const tokensSource = styledSource('tokens.styles.ts');

const long = (hex: string) =>
  hex.length === 4
    ? `#${[...hex.slice(1)].map((digit) => digit + digit).join('')}`
    : hex;

export type ColorToken = {
  dark: string;
  description: string;
  light: string;
  name: string;
};

const descriptions: Record<string, string> = {
  ash: 'Secondary text, like descriptions and placeholders. At least 4.5:1 on paper.',
  chalk:
    'Behind disabled and read-only controls, hovered rows and other quiet surfaces.',
  ember:
    "The accent. Fills and what's selected. At least 3:1 on paper.",
  'ember-deep':
    'The accent for small text, errors, and paper text on a fill. At least 4.5:1 on paper.',
  ink: 'Text, borders and the hard shadows raised surfaces cast.',
  paper: 'What everything sits on. Ink and paper trade places in the dark.',
  steel: 'Focus rings and focus shadows. At least 3:1 on paper.',
  'steel-deep': 'Steel for small text. At least 4.5:1 on paper.',
};

export const colors: ColorToken[] = [
  ...tokensSource.matchAll(
    /--slab-styled-([\w-]+), light-dark\((#[\da-f]+), (#[\da-f]+)\)/g,
  ),
].map(([, name, light, dark]) => ({
  dark: long(dark!),
  description: descriptions[name!] ?? '',
  light: long(light!),
  name: name!,
}));

export const fonts = [
  ...tokensSource.matchAll(/--slab-styled-(font-[\w]+),\s*([^;]+?)\s*\);/g),
].map(([, name, stack]) => ({
  name: name!,
  stack: stack!.replaceAll(/\s*\n\s*/g, ' '),
}));

/** Ready-made palettes, light then dark for each color, to start from. */
export const presets: {
  colors: Record<string, [light: string, dark: string]>;
  name: string;
}[] = [
  {
    colors: Object.fromEntries(
      colors.map(({ dark, light, name }) => [name, [light, dark]]),
    ),
    name: 'Slab',
  },
  {
    colors: {
      ash: ['#4d5b6e', '#9aa8ba'],
      chalk: ['#eef2f7', '#1a2431'],
      ember: ['#2563eb', '#4f8cff'],
      'ember-deep': ['#1d4ed8', '#8ab4ff'],
      ink: ['#0f1b2d', '#e8eef7'],
      paper: ['#ffffff', '#0f1720'],
    },
    name: 'Harbor',
  },
  {
    colors: {
      ash: ['#56604f', '#a1ac9a'],
      chalk: ['#eef2e8', '#1f271f'],
      ember: ['#3f7d3a', '#5fae58'],
      'ember-deep': ['#2f6a2b', '#8fd488'],
      ink: ['#18201a', '#e9f0e4'],
      paper: ['#fbfcf8', '#141a14'],
    },
    name: 'Moss',
  },
  {
    colors: {
      ash: ['#64566b', '#b2a3b9'],
      chalk: ['#f4eef6', '#281d2e'],
      ember: ['#8e3fb0', '#b06ad6'],
      'ember-deep': ['#74309a', '#d4a2ef'],
      ink: ['#221628', '#f1e8f4'],
      paper: ['#fffbff', '#1b1320'],
    },
    name: 'Plum',
  },
];

/** Font stacks to try, made of fonts most systems already have. */
export const fontChoices = [
  { name: 'System', stack: 'system-ui, sans-serif' },
  {
    name: 'Humanist',
    stack:
      "Seravek, 'Gill Sans Nova', Ubuntu, Calibri, 'DejaVu Sans', source-sans-pro, sans-serif",
  },
  {
    name: 'Transitional serif',
    stack: "Charter, 'Bitstream Charter', 'Sitka Text', Cambria, serif",
  },
  {
    name: 'Rounded',
    stack:
      "ui-rounded, 'Hiragino Maru Gothic ProN', Quicksand, Comfortaa, Manjari, 'Arial Rounded MT', 'Arial Rounded MT Bold', Calibri, source-sans-pro, sans-serif",
  },
  {
    name: 'Monospace',
    stack: "ui-monospace, 'Cascadia Code', Menlo, Consolas, monospace",
  },
];

/** All of the CSS half in one file: the tokens, then each element. */
export function bundleCss(): string {
  return `/*
  Slab's styled examples, as plain CSS, from the starter kit for
  slab-elements ${version}: ${site}starter-kit/

  Import the elements you use from slab-elements and load this file. It styles
  the headless elements from outside, with ::part() and :state(), so it works
  in any framework. Theme it with the --slab-styled-* properties on :root.
  Not here, because only their shadow roots can style them, so use the Lit
  half for these: ${insideOnly.join(', ')}.
*/

${tokensCss()}
${css.map(({ css, tag }) => `/* <${tag}> */\n\n${css.trim()}\n`).join('\n')}`;
}

const readme = () => `# Slab starter kit

Every styled example from ${site}, from slab-elements ${version}. Each one is
a headless Slab element with a design on top. Copy what you need into your
project, theme it, and change whatever you like. It's yours now.

Your project needs \`slab-elements\` and \`lit\`:

\`\`\`sh
npm install slab-elements lit
\`\`\`

## lit/

Each styled element is a Lit subclass of the headless one, with \`styles\`
set and a tag of its own, \`slab-styled-*\`. They import each class from its
class module, so the headless \`slab-*\` tags aren't registered too.

- \`tokens.styles.ts\`: the colors and fonts every element shares.
- \`<name>.ts\`: an element. Importing it registers its tag.
- \`<name>.styles.ts\`: its styles, where an element has its own file for them.
- \`index.ts\`: imports them all.

Rename the tags to your own prefix with a find and replace of
\`slab-styled-\`. Your TypeScript config needs
\`"experimentalDecorators": true\` and \`"useDefineForClassFields": false\`.

## css/

The same styles as plain CSS, written from outside each element with
\`::part()\` and \`:state()\`, so React, Vue, Svelte, Angular, Ember and plain
HTML can use the headless elements with no subclass.

- \`tokens.css\`: the colors and fonts, as custom properties on \`:root\`.
- \`<name>.css\`: an element, by its headless tag, like \`slab-checkbox\`.
- \`slab-styled.css\`: all of them in one file, tokens first.

Import the elements you use, then load the CSS:

\`\`\`js
import 'slab-elements/checkbox.js';
import './css/tokens.css';
import './css/checkbox.css';
\`\`\`

${insideOnly.length} elements style a native control's own pseudo-elements,
like a range input's thumb, which only their shadow root can reach. They're
only in \`lit/\`: ${insideOnly.map((tag) => `\`${tag}\``).join(', ')}.

## Theming

Set the \`--slab-styled-*\` properties on \`:root\`, and every element picks
them up. Each color takes \`light-dark()\`, so it follows the page's
\`color-scheme\`. Build a theme at ${site}starter-kit/#theme.

\`\`\`css
:root {
  color-scheme: light dark;
  --slab-styled-ember: light-dark(#2563eb, #4f8cff);
  --slab-styled-font-body: system-ui, sans-serif;
}
\`\`\`

Borders, shadows, shapes and motion live in each element's styles. Change
them there. The styles use only what Slab documents for each element, its
parts, states and slots, so they keep working as Slab updates. Each
element's parts and states are on its page at ${site}components/.
`;

/** Every file in the kit, by its path in the zip. */
export function kitFiles(): { code: string; path: string }[] {
  // Read from the package, by each class's own module, as a consumer's
  // subclass would.
  const lit = styledModules(true).map((name) => ({
    code: styledSource(name).replaceAll(
      /from '\.\.\/([\w.-]+)\.js'/g,
      "from 'slab-elements/$1.class.js'",
    ),
    path: `lit/${name}`,
  }));

  const index = modules
    .map((module) => `import './${module.replace(/\.ts$/, '.js')}';`)
    .join('\n');

  return [
    { code: readme(), path: 'slab-starter-kit/README.md' },
    ...lit.map((file) => ({ ...file, path: `slab-starter-kit/${file.path}` })),
    { code: `${index}\n`, path: 'slab-starter-kit/lit/index.ts' },
    { code: tokensCss(), path: 'slab-starter-kit/css/tokens.css' },
    ...css.map(({ css, module }) => ({
      code: `${css.trim()}\n`,
      path: `slab-starter-kit/css/${module}.css`,
    })),
    { code: bundleCss(), path: 'slab-starter-kit/css/slab-styled.css' },
  ];
}

export const sections: Section[] = [
  {
    id: 'download',
    heading: 'Download it',
    text: `Each component's page has a styled example to copy. The starter kit is all of them at once, ${modules.length} elements in two forms: Lit subclasses you register under your own tags, and plain CSS for the headless elements in any framework. [The zip](${site}${zipPath}) has both and a README. [One CSS file](${site}${cssPath}) has the CSS half, if that's all you want.`,
    stats: [
      { label: 'Styled elements', value: String(modules.length) },
      { label: 'Also as plain CSS', value: String(css.length) },
      {
        label: 'Colors and fonts to theme',
        value: String(colors.length + fonts.length),
      },
    ],
  },
  {
    id: 'theme',
    heading: 'Make a theme',
    text: 'Pick a palette and fonts and watch the kit take them. Each color has a light and a dark value, so a theme follows the page into dark mode. Copy the CSS when it looks right.',
  },
  {
    id: 'css',
    heading: 'Use the CSS',
    text: "Import the headless elements you use, then load the kit's CSS and your theme. The CSS selects each element by its own tag, `slab-checkbox` rather than `slab-styled-checkbox`, and reaches inside it with `::part()` and `:state()`, so there's nothing to register and nothing to wrap.",
    code: {
      code: `import 'slab-elements/checkbox.js';
import 'slab-elements/select.js';
import 'slab-elements/option.js';

import './slab-starter-kit/css/slab-styled.css';
import './theme.css';`,
      label: 'main.js',
      lang: 'js',
    },
    coda: `Or load only the files for the elements you use, after \`tokens.css\`. ${insideOnly.length} elements are missing from the CSS, because their styles reach a native control's own pseudo-elements, like a range input's thumb, which only their shadow root can: ${insideOnly.map((tag) => `\`${tag}\``).join(', ')}. Use their Lit subclasses.`,
  },
  {
    id: 'lit',
    heading: 'Or the Lit subclasses',
    text: 'Each element in `lit/` extends the headless class and sets `styles`. They import each class from its class module, so only their own tags are registered. Rename those tags to your prefix with one find and replace of `slab-styled-`. TypeScript needs `experimentalDecorators` and `useDefineForClassFields: false`, as for any Lit decorator.',
    code: {
      code: `// Every element in the kit, or import only the ones you use.
import './slab-starter-kit/lit/index.js';`,
      label: 'main.ts',
      lang: 'ts',
    },
  },
  {
    id: 'tokens',
    heading: 'What each token does',
    text: "Set any of these on `:root` and every element picks it up, shadow roots and all. Each color takes `light-dark()`, so set `color-scheme` on the page as well. In forced colors, like Windows' contrast themes, the kit swaps them all for the user's system colors.",
    points: [
      ...colors.map(({ description, name }) => ({
        text: description,
        title: `--slab-styled-${name}`,
      })),
      ...fonts.map(({ name }) => ({
        text:
          {
            'font-body': 'Values, descriptions and most of what you read.',
            'font-display':
              "Labels and headings, like a field's label or a Dialog's.",
            'font-mono':
              'Small print with a technical feel, like weekdays on a Calendar and the digits of a Pin Input.',
          }[name] ?? '',
        title: `--slab-styled-${name}`,
      })),
    ],
  },
  {
    id: 'own',
    heading: 'Then change anything',
    text: "The tokens are just a starting point. Borders, shadows, shapes and motion are in each element's styles, so change them there. The styles use only what each element documents, its parts, states and slots, never its private markup, so they keep working as Slab updates. Each element's parts and states are in its [API reference](components/).",
  },
];
