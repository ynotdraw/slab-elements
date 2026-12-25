// One page for every component: `?c=combobox` renders Combobox's docs
// example, the `example` in its page's frontmatter, after a Start button.
// `?c=native-range` renders a native element to compare one with instead. The
// elements load the way the docs site loads them, a styled one from
// `src/styled` and a headless one from `src`, and the examples' buttons work
// the way they do there.
import '../site/src/styles/global.css';
import '../site/src/styles/examples.css';
import { listen, setIndeterminate } from '../site/src/scripts/example-hooks.ts';

const pages = import.meta.glob('../site/src/content/components/*.md', {
  import: 'default',
  query: '?raw',
});

const styled = import.meta.glob([
  '../src/styled/*.ts',
  '!../src/styled/*.styles.ts',
]);

const headless = import.meta.glob([
  '../src/*.ts',
  '!../src/*.stories.ts',
  '!../src/*.styles.ts',
  '!../src/*.test.*.ts',
]);

// "tree.item.ts" defines `slab-tree-item`, so a module's tag is its file name
// with its dots made dashes.
const tagFor = (prefix, path) =>
  `${prefix}${path.split('/').at(-1).replace(/\.ts$/, '').replaceAll('.', '-')}`;

const loaders = new Map([
  ...Object.entries(styled).map(([path, load]) => [
    tagFor('slab-styled-', path),
    load,
  ]),
  ...Object.entries(headless).map(([path, load]) => [
    tagFor('slab-', path),
    load,
  ]),
]);

// The frontmatter's `example: |`, a YAML block scalar: the lines after it
// that are indented, with the indentation taken off.
const exampleIn = (page) => {
  const lines = page.split('\n');
  const start = lines.indexOf('example: |');

  if (start === -1) {
    return;
  }

  const end = lines.findIndex(
    (line, index) => index > start && line !== '' && !line.startsWith('  '),
  );

  return lines
    .slice(start + 1, end)
    .map((line) => line.slice(2))
    .join('\n');
};

// Native elements to compare a component with, built like its example, so a
// difference between the two is the component's and what they share is
// Safari's or VoiceOver's.
const natives = {
  'ad-slab': `<button class="styled-button" type="button" data-show-modal="x">Cancel the pour</button><slab-styled-alert-dialog id="x" label="Cancel Friday's pour?" description="The ready-mix order for Lot 14 is released, and the crew is told to stand down. The plant charges a restocking fee after noon Thursday." cancel-label="Keep it"><form method="dialog"><button class="styled-button" value="cancel-pour">Cancel pour</button></form></slab-styled-alert-dialog>`,
  'ad-slab-wait': `<button class="styled-button" type="button" data-show-modal="x">Cancel the pour</button><slab-styled-alert-dialog id="x" label="Cancel Friday's pour?" description="The ready-mix order for Lot 14 is released, and the crew is told to stand down. The plant charges a restocking fee after noon Thursday." cancel-label="Keep it"><form method="dialog"><button class="styled-button" value="cancel-pour">Cancel pour</button></form></slab-styled-alert-dialog>`,
  'ad-slab-short': `<button class="styled-button" type="button" data-show-modal="x">Cancel the pour</button><slab-styled-alert-dialog id="x" label="Cancel Friday's pour?" description="It is Lot 14." cancel-label="Keep it"><form method="dialog"><button class="styled-button" value="cancel-pour">Cancel pour</button></form></slab-styled-alert-dialog>`,
  'ad-slab-none': `<button class="styled-button" type="button" data-show-modal="x">Cancel the pour</button><slab-styled-alert-dialog id="x" label="Cancel Friday's pour?"  cancel-label="Keep it"><form method="dialog"><button class="styled-button" value="cancel-pour">Cancel pour</button></form></slab-styled-alert-dialog>`,
  'ad-native-alert': `<button class="styled-button" type="button" data-show-modal="x">Cancel the pour</button><dialog aria-labelledby="xl" aria-describedby="xd" role="alertdialog" id="x"><div id="xl">Cancel Friday's pour?</div><div id="xd">The ready-mix order for Lot 14 is released, and the crew is told to stand down. The plant charges a restocking fee after noon Thursday.</div><button autofocus type="button">Keep it</button><form method="dialog"><button class="styled-button" value="cancel-pour">Cancel pour</button></form></dialog>`,
  'ad-native-alert-nodesc': `<button class="styled-button" type="button" data-show-modal="x">Cancel the pour</button><dialog aria-labelledby="xl" role="alertdialog" id="x"><div id="xl">Cancel Friday's pour?</div><div id="xd">The ready-mix order for Lot 14 is released, and the crew is told to stand down. The plant charges a restocking fee after noon Thursday.</div><button autofocus type="button">Keep it</button><form method="dialog"><button class="styled-button" value="cancel-pour">Cancel pour</button></form></dialog>`,
  'ad-native-dialog': `<button class="styled-button" type="button" data-show-modal="x">Cancel the pour</button><dialog aria-labelledby="xl" aria-describedby="xd" id="x"><div id="xl">Cancel Friday's pour?</div><div id="xd">The ready-mix order for Lot 14 is released, and the crew is told to stand down. The plant charges a restocking fee after noon Thursday.</div><button autofocus type="button">Keep it</button><form method="dialog"><button class="styled-button" value="cancel-pour">Cancel pour</button></form></dialog>`,

  'native-details': `<details>
      <summary>Why keep it wet?</summary>
      Concrete cures by reacting with water, not by drying.
    </details>`,
  'native-range': `<label for="native-range">Slump</label>
    <input aria-describedby="native-range-description" id="native-range" max="7" min="2" step="0.5" type="range" value="4" />
    <p id="native-range-description">Inches. A wetter mix is easier to place and weaker once it cures.</p>`,
  'native-svg': `<svg aria-label="A square code" height="160" role="img" viewBox="0 0 8 8" width="160">
      <path d="M1 1h3v3H1zM5 5h2v2H5z" />
    </svg>
    <p>Scan for this page on your phone</p>`,
  'native-toggle': `<button aria-pressed="false" class="styled-button" id="native-toggle" type="button">Grid lines</button>`,
};

const component = new URLSearchParams(location.search).get('c') ?? '';
const page = await pages[`../site/src/content/components/${component}.md`]?.();
const example = natives[component] ?? (page ? exampleIn(page) : undefined);
const container = document.querySelector('#example');

// Hidden until its elements are defined. Before then, what's in a closed
// Dialog is plain content that VoiceOver reads as the page loads, and its
// cursor is left on an element that's hidden once the Dialog upgrades. Then
// opening the Dialog says nothing.
container.hidden = true;

if (example) {
  document.title = `${component} · VoiceOver checks`;
  container.innerHTML = example;
} else {
  container.textContent = `No example named "${component}".`;
}

const tags = new Set(
  [...document.querySelectorAll(':not(:defined)')].map(
    ({ localName }) => localName,
  ),
);

await Promise.all([...tags].map((tag) => loaders.get(tag)?.()));

setIndeterminate();
listen();

// A Toast dismisses itself 5 seconds after it's shown, and its script's F6
// comes about 5 seconds after the Enter that shows it, because each step
// listens for a while first. So F6 sometimes found the Toast already gone.
// Longer here, so the script tests the Toast and not the race.
for (const toast of container.querySelectorAll('slab-styled-toast')) {
  toast.duration = 30_000;
}

const toggle = container.querySelector('#native-toggle');

toggle?.addEventListener('click', () => {
  toggle.ariaPressed = String(toggle.ariaPressed !== 'true');
});

// VoiceOver reads a page as it loads, and focus follows what it reads, so
// the example would have focus before the first key. It's inert until the
// first key on Start, so focus stays there, and that key's Tab goes into it.
const start = document.querySelector('#start');
container.inert = true;
container.hidden = false;

start.addEventListener(
  'keydown',
  () => {
    container.inert = false;
  },
  { once: true },
);

// Ready, for `check-steps.js`, which waits for this before its first step.
document.documentElement.dataset.ready = '';
start.focus();
