import { html } from 'lit';
import { expect, test } from './playwright/test.js';

test('is accessible', { tag: '@accessibility' }, async ({ render, page }) => {
  await render(
    () => html`
      <slab-autocomplete label="Label" name="name" placeholder="Search">
        <slab-option value="one" selected>One</slab-option>
        <slab-option value="two">Two</slab-option>
        <slab-option value="three" disabled>Three</slab-option>

        <div slot="description">Description</div>
        <span slot="empty">No results</span>
      </slab-autocomplete>
    `,
  );

  await expect(page).toBeAccessible('slab-autocomplete');

  await expect(page.locator('slab-autocomplete')).toMatchAriaSnapshot(`
    - text: Label
    - combobox "Label"
    - listbox "Label":
      - option "One" [selected]
      - option "Two"
      - option "Three" [disabled]
    - text: Description
  `);

  const input = page.getByRole('combobox');

  await expect(input).toHaveAccessibleDescription('Description');
  await expect(input).toHaveAttribute('aria-autocomplete', 'list');
  await expect(input).toHaveAttribute('aria-expanded', 'true');
  await expect(input).toHaveAttribute('placeholder', 'Search');

  // Only the input is in the tab order. The listbox is moved through from it.
  await expect(page.getByRole('listbox')).not.toHaveAttribute('tabindex');
});

test(
  'is accessible when multiple and grouped',
  { tag: '@accessibility' },
  async ({ render, page }) => {
    await render(
      () => html`
        <slab-autocomplete label="Label" multiple>
          <slab-option-group label="Fruit">
            <slab-option selected>Apple</slab-option>
          </slab-option-group>
          <slab-option-group label="Vegetables">
            <slab-option>Carrot</slab-option>
          </slab-option-group>
        </slab-autocomplete>
      `,
    );

    await expect(page).toBeAccessible('slab-autocomplete');
  },
);

test(
  'points its input at its active option',
  { tag: '@accessibility' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-autocomplete label="Label">
          <slab-option>One</slab-option>
          <slab-option>Two</slab-option>
        </slab-autocomplete>`,
    );

    const input = page.getByRole('combobox');

    await input.focus();
    await page.keyboard.press('ArrowDown');

    expect(
      await input.evaluate((element) => {
        return element.ariaActiveDescendantElement?.textContent;
      }),
    ).toBe('Two');

    expect(
      await page.getByRole('listbox').evaluate((element) => {
        return element.ariaActiveDescendantElement;
      }),
    ).toBeNull();
  },
);

test(
  'hides its listbox, and groups left empty, and shows its "empty" slot when nothing matches',
  { tag: '@accessibility' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-autocomplete label="Label">
          <slab-option-group label="Fruit">
            <slab-option>Apple</slab-option>
          </slab-option-group>
          <slab-option-group label="Vegetables">
            <slab-option>Carrot</slab-option>
          </slab-option-group>
          <span slot="empty">No results</span>
        </slab-autocomplete>`,
    );

    const host = page.locator('slab-autocomplete');

    await expect(page.getByText('No results')).toBeHidden();

    await page.getByRole('combobox').fill('carr');

    await expect(host).toMatchAriaSnapshot(`
      - text: Label
      - combobox "Label"
      - listbox "Label":
        - group "Vegetables":
          - option "Carrot"
    `);

    await page.getByRole('combobox').fill('z');

    await expect(host).toMatchAriaSnapshot(`
      - text: Label
      - combobox "Label"
      - text: No results
    `);

    await expect(page.getByRole('combobox')).toHaveAttribute(
      'aria-expanded',
      'false',
    );

    expect(
      await host.evaluate((element) => element.matches(':state(empty)')),
    ).toBe(true);
  },
);

test(
  'keeps its listbox shown while busy, even when nothing matches',
  { tag: '@accessibility' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-autocomplete label="Label" busy>
          <slab-option>One</slab-option>
          <span slot="empty">No results</span>
          <span slot="loading">Loading</span>
        </slab-autocomplete>`,
    );

    const host = page.locator('slab-autocomplete');

    await page.getByRole('combobox').fill('z');

    await expect(page.getByText('Loading')).toBeVisible();
    await expect(page.getByText('No results')).toBeHidden();

    expect(
      await host.evaluate((element) => element.matches(':state(empty)')),
    ).toBe(false);
  },
);
