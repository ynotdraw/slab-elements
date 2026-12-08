import { html } from 'lit';
import { expect, test } from './playwright/test.js';

test('is accessible', { tag: '@accessibility' }, async ({ render, page }) => {
  await render(
    () =>
      html`<p>
        <slab-highlight query="slab"
          >Slab on grade, poured as one slab.</slab-highlight
        >
      </p>`,
  );

  await expect(page).toBeAccessible('slab-highlight');
});

test(
  'reads as its text, with its matches marked',
  { tag: '@accessibility' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<p>
          <slab-highlight query="slab">Slab on grade</slab-highlight>
        </p>`,
    );

    await expect(page.locator('p')).toMatchAriaSnapshot(`
    - paragraph:
      - mark: Slab
      - text: on grade
  `);
  },
);

test(
  "leaves the name of an Option it's in alone",
  { tag: '@accessibility' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-listbox label="Crew">
          <slab-option value="mason"
            ><slab-highlight query="ma">Mason</slab-highlight></slab-option
          >
          <slab-option value="finisher"
            ><slab-highlight query="ma">Finisher</slab-highlight></slab-option
          >
        </slab-listbox>`,
    );

    await expect(page.locator('slab-listbox')).toMatchAriaSnapshot(`
    - listbox "Crew":
      - option "Mason"
      - option "Finisher"
  `);

    await expect(page.locator('slab-option').first()).toHaveJSProperty(
      'text',
      'Mason',
    );
  },
);
