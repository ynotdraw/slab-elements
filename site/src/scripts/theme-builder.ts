// The starter kit's theme builder: sets each color and font the form picks on
// the preview, as the same `--slab-styled-*` properties a page sets on
// `:root`, checks the colors' contrast, and writes the CSS to copy.

const tokens = ['ink', 'paper', 'ash', 'chalk', 'ember', 'ember-deep'];

// WCAG's relative luminance of a "#rrggbb" color.
function luminance(hex: string) {
  const [red = 0, green = 0, blue = 0] = [1, 3, 5].map((index) => {
    const channel = Number.parseInt(hex.slice(index, index + 2), 16) / 255;

    return channel <= 0.039_28
      ? channel / 12.92
      : ((channel + 0.055) / 1.055) ** 2.4;
  });

  return 0.2126 * red + 0.7152 * green + 0.0722 * blue;
}

function contrast(a: string, b: string) {
  const [lighter = 0, darker = 0] = [luminance(a), luminance(b)].toSorted(
    (x, y) => y - x,
  );

  return (lighter + 0.05) / (darker + 0.05);
}

// What each pair is for, and the least WCAG asks of it: 4.5:1 for text, 3:1
// for borders, fills and focus rings.
const checks = [
  { background: 'paper', foreground: 'ink', minimum: 4.5, name: 'Ink text' },
  { background: 'paper', foreground: 'ash', minimum: 4.5, name: 'Ash text' },
  {
    background: 'chalk',
    foreground: 'ash',
    minimum: 4.5,
    name: 'Ash text on chalk',
  },
  {
    background: 'paper',
    foreground: 'ember',
    minimum: 3,
    name: 'Ember fills and rings',
  },
  {
    background: 'paper',
    foreground: 'ember-deep',
    minimum: 4.5,
    name: 'Ember-deep text',
  },
];

function setUp(builder: HTMLElement) {
  const form = builder.querySelector<HTMLFormElement>('[data-theme-form]');
  const preview = builder.querySelector<HTMLElement>('[data-preview]');
  const output = builder.querySelector<HTMLElement>('[data-theme-css]');
  const list = builder.querySelector<HTMLElement>('[data-contrast]');
  const heading = builder.querySelector<HTMLElement>('[data-contrast-scheme]');

  if (!form || !preview || !output || !list || !heading) {
    return;
  }

  const input = (token: string, scheme: string) =>
    form.querySelector<HTMLInputElement>(
      `input[data-token="${token}"][data-scheme="${scheme}"]`,
    );

  const fonts = [
    ...form.querySelectorAll<HTMLSelectElement>('select[data-font]'),
  ];

  const scheme = () =>
    form.querySelector<HTMLInputElement>('[data-scheme-choice]:checked')
      ?.value ?? 'light';

  function update() {
    const lines = ['  color-scheme: light dark;'];

    for (const token of tokens) {
      const light = input(token, 'light')?.value;
      const dark = input(token, 'dark')?.value;
      const value = `light-dark(${light}, ${dark})`;

      preview!.style.setProperty(`--slab-styled-${token}`, value);
      lines.push(`  --slab-styled-${token}: ${value};`);
    }

    for (const select of fonts) {
      const property = `--slab-styled-${select.dataset.font}`;

      if (select.value) {
        preview!.style.setProperty(property, select.value);
        lines.push(`  ${property}: ${select.value};`);
      } else {
        // The kit's own, which the site already loads.
        preview!.style.removeProperty(property);
      }
    }

    output!.textContent = `:root {\n${lines.join('\n')}\n}`;

    const current = scheme();
    preview!.dataset.scheme = current;
    heading!.textContent = current;

    list!.replaceChildren(
      ...checks.map(({ background, foreground, minimum, name }) => {
        const ratio = contrast(
          input(foreground, current)?.value ?? '#000000',
          input(background, current)?.value ?? '#ffffff',
        );

        const item = document.createElement('li');
        const value = document.createElement('strong');

        value.textContent = `${ratio.toFixed(2)}:1`;
        item.append(`${name}: `, value);

        if (ratio < minimum) {
          item.classList.add('fails');
          item.append(`, below ${minimum}:1`);
        }

        return item;
      }),
    );
  }

  form.addEventListener('input', update);
  form.addEventListener('change', update);

  form.addEventListener('click', (event) => {
    const button =
      event.target instanceof Element
        ? event.target.closest<HTMLButtonElement>('[data-preset]')
        : null;

    if (!button?.dataset.preset) {
      return;
    }

    const values = JSON.parse(button.dataset.preset) as Record<
      string,
      [string, string]
    >;

    for (const [token, [light, dark]] of Object.entries(values)) {
      const lightInput = input(token, 'light');
      const darkInput = input(token, 'dark');

      if (lightInput && darkInput) {
        lightInput.value = light;
        darkInput.value = dark;
      }
    }

    update();
  });

  update();
}

document.addEventListener('astro:page-load', () => {
  for (const builder of document.querySelectorAll<HTMLElement>(
    '[data-theme-builder]',
  )) {
    setUp(builder);
  }
});
