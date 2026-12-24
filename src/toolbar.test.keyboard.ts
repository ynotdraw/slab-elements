import { html } from 'lit';
import { expect, test } from './playwright/test.js';

test(
  'moves focus via ArrowRight and ArrowLeft, wrapping and skipping disabled controls',
  { tag: '@keyboard' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-toolbar label="Label">
          <button>One</button>
          <button disabled>Two</button>
          <button>Three</button>
        </slab-toolbar>`,
    );

    const buttons = page.locator('button');

    await page.keyboard.press('Tab');
    await expect(buttons.nth(0)).toBeFocused();

    await page.keyboard.press('ArrowRight');
    await expect(buttons.nth(2)).toBeFocused();
    await expect(buttons.nth(2)).toHaveAttribute('tabindex', '0');
    await expect(buttons.nth(0)).toHaveAttribute('tabindex', '-1');

    await page.keyboard.press('ArrowRight');
    await expect(buttons.nth(0)).toBeFocused();

    await page.keyboard.press('ArrowLeft');
    await expect(buttons.nth(2)).toBeFocused();

    // Not the vertical arrows when horizontal.
    await page.keyboard.press('ArrowDown');
    await expect(buttons.nth(2)).toBeFocused();
  },
);

test(
  'moves focus to the first and last controls via Home and End',
  { tag: '@keyboard' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-toolbar label="Label">
          <button>One</button>
          <button>Two</button>
          <button>Three</button>
        </slab-toolbar>`,
    );

    const buttons = page.locator('button');

    await page.keyboard.press('Tab');
    await page.keyboard.press('End');
    await expect(buttons.nth(2)).toBeFocused();

    await page.keyboard.press('Home');
    await expect(buttons.nth(0)).toBeFocused();
  },
);

test(
  'uses ArrowDown and ArrowUp when `orientation="vertical"`',
  { tag: '@keyboard' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-toolbar label="Label" orientation="vertical">
          <button>One</button>
          <button>Two</button>
        </slab-toolbar>`,
    );

    const buttons = page.locator('button');

    await page.keyboard.press('Tab');
    await page.keyboard.press('ArrowRight');
    await expect(buttons.nth(0)).toBeFocused();

    await page.keyboard.press('ArrowDown');
    await expect(buttons.nth(1)).toBeFocused();

    await page.keyboard.press('ArrowUp');
    await expect(buttons.nth(0)).toBeFocused();
  },
);

test(
  'returns focus to the most recently focused control via Tab',
  { tag: '@keyboard' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<button>Before</button>

          <slab-toolbar label="Label">
            <button>One</button>
            <button>Two</button>
          </slab-toolbar>

          <button>After</button>`,
    );

    await page.getByRole('button', { name: 'Before' }).focus();
    await page.keyboard.press('Tab');
    await page.keyboard.press('ArrowRight');
    await page.keyboard.press('Tab');
    await expect(page.getByRole('button', { name: 'After' })).toBeFocused();

    await page.keyboard.press('Shift+Tab');
    await expect(page.getByRole('button', { name: 'Two' })).toBeFocused();
  },
);

test(
  'leaves the arrow keys to a control that edits text',
  { tag: '@keyboard' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-toolbar label="Label">
          <input aria-label="Input" value="Text" />
          <button>One</button>
        </slab-toolbar>`,
    );

    await page.keyboard.press('Tab');
    await page.keyboard.press('ArrowRight');

    await expect(page.getByRole('textbox')).toBeFocused();
  },
);

test(
  'leaves modified and cancelled keys alone',
  { tag: '@keyboard' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-toolbar label="Label">
          <button>One</button>
          <button>Two</button>
        </slab-toolbar>`,
    );

    const one = page.getByRole('button', { name: 'One' });

    await one.evaluate((element) => {
      element.addEventListener('keydown', (event) => {
        if (event instanceof KeyboardEvent && event.key === 'End') {
          event.preventDefault();
        }
      });
    });

    await page.keyboard.press('Tab');
    await page.keyboard.press('Alt+ArrowRight');
    await page.keyboard.press('End');
    await page.keyboard.press('a');

    await expect(one).toBeFocused();
  },
);

test(
  'swaps ArrowLeft and ArrowRight when right to left',
  { tag: '@keyboard' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<div dir="rtl">
          <slab-toolbar label="Label">
            <button>One</button>
            <button>Two</button>
            <button>Three</button>
          </slab-toolbar>
        </div>`,
    );

    const buttons = page.locator('button');

    await page.keyboard.press('Tab');
    await expect(buttons.nth(0)).toBeFocused();

    await page.keyboard.press('ArrowLeft');
    await expect(buttons.nth(1)).toBeFocused();

    await page.keyboard.press('ArrowRight');
    await expect(buttons.nth(0)).toBeFocused();
  },
);

test(
  "leaves the arrow keys to a Slab field's input",
  { tag: '@keyboard' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-toolbar label="Label"
          ><slab-text-field
            hide-label
            label="Font"
            value="Arial"
          ></slab-text-field
          ><button type="button">Bold</button></slab-toolbar
        >`,
    );

    const input = page.getByRole('textbox');

    await input.focus();
    await page.keyboard.press('Home');
    await page.keyboard.press('ArrowRight');
    await page.keyboard.type('-');

    await expect(input).toBeFocused();
    await expect(input).toHaveValue('A-rial');
  },
);

test(
  "moves between a Toggle Group's buttons and the other controls",
  { tag: '@keyboard' },
  async ({ render, page }) => {
    await render(
      () => html`
        <slab-toolbar label="Label">
          <button>One</button>
          <slab-toggle-group label="Toggle Group">
            <slab-toggle-group-button value="a">Two</slab-toggle-group-button>
            <slab-toggle-group-button value="b">Three</slab-toggle-group-button>
            <slab-toggle-group-button disabled value="c"
              >Disabled</slab-toggle-group-button
            >
          </slab-toggle-group>
          <button>Four</button>
        </slab-toolbar>
        <button>After</button>
      `,
    );

    const button = (name: string) => page.getByRole('button', { name });

    await page.keyboard.press('Tab');
    await expect(button('One')).toBeFocused();

    for (const name of ['Two', 'Three', 'Four', 'One']) {
      await page.keyboard.press('ArrowRight');
      await expect(button(name)).toBeFocused();
    }

    await page.keyboard.press('ArrowRight');
    await page.keyboard.press('ArrowRight');
    await page.keyboard.press('Space');

    await expect(button('Three')).toHaveAttribute('aria-pressed', 'true');

    // The toolbar is one Tab stop, and remembers which control was last.
    await page.keyboard.press('Tab');
    await expect(button('After')).toBeFocused();

    await page.keyboard.press('Shift+Tab');
    await expect(button('Three')).toBeFocused();

    // The Toggle Group makes its first button tabbable.
    await page
      .locator('slab-toggle-group-button')
      .last()
      .evaluate((element) => {
        element.toggleAttribute('disabled', false);
      });

    await expect(page.locator('slab-toolbar [tabindex="0"]')).toHaveCount(1);

    await page.keyboard.press('ArrowRight');
    await expect(button('Disabled')).toBeFocused();
  },
);
