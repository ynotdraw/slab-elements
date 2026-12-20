import { html } from 'lit';
import { expect, test } from './playwright/test.js';
import type TokenField from './token-field.js';

test(
  'adds a token for the Option clicked',
  { tag: '@mouse' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-token-field label="Label">
          <slab-option value="u1">Ann Lee</slab-option>
          <slab-option value="u2"><span>Bo Chen</span></slab-option>
          <slab-option value="u3" disabled>Cy Annis</slab-option>
        </slab-token-field>`,
    );

    const host = page.locator('slab-token-field');
    const textbox = page.getByRole('textbox');

    await textbox.pressSequentially('@');

    // Nothing for a disabled one.
    await page.locator('slab-option').nth(2).click({ force: true });

    await expect(host).toHaveJSProperty('value', '@');

    // On an element inside the Option.
    await expect(host).toDispatchEvents(
      () => page.locator('slab-option span').click(),
      [{ type: 'input' }],
    );

    await expect(host).toHaveJSProperty('value', '@Bo Chen ');
    await expect(page.getByRole('listbox')).toBeHidden();

    // The click's "mousedown" is cancelled, so focus stays in the textarea.
    await expect(textbox).toBeFocused();

    await expect(host).toHaveJSProperty('tokens', [
      { start: 0, text: '@Bo Chen', value: 'u2' },
    ]);

    // Between Options, nothing.
    await textbox.pressSequentially('@');

    await page.getByRole('listbox').click({ position: { x: 1, y: 1 } });

    await expect(host).toHaveJSProperty('value', '@Bo Chen @');
  },
);

test(
  'moves a caret clicked inside a token to its nearer edge',
  { tag: '@mouse' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-token-field label="Label" style="font: 16px monospace">
          <slab-option value="u1">Ann Leeson</slab-option>
        </slab-token-field>`,
    );

    const host = page.locator('slab-token-field');
    const token = page.locator('[part~="token"]');

    await page.getByRole('textbox').pressSequentially('@an');
    await page.keyboard.press('Enter');

    const box = await token.boundingBox();
    const x = box?.x ?? 0;
    const y = (box?.y ?? 0) + (box?.height ?? 0) / 2;
    const width = box?.width ?? 0;

    // Near its start.
    await page.mouse.click(x + width * 0.2, y);

    expect(
      await host.evaluate((element: TokenField) => element.selectionStart),
    ).toBe(0);

    // Near its end.
    await page.mouse.click(x + width * 0.8, y);

    expect(
      await host.evaluate((element: TokenField) => element.selectionEnd),
    ).toBe(11);
  },
);

test(
  'puts the caret at the end when its padding is pressed',
  { tag: '@mouse' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<style>
            slab-token-field::part(field) {
              padding: 2rem;
            }
          </style>
          <slab-token-field label="Label" value="Hello"></slab-token-field>`,
    );

    const host = page.locator('slab-token-field');

    await page.locator('[part~="field"]').click({ position: { x: 4, y: 4 } });

    await expect(page.getByRole('textbox')).toBeFocused();

    expect(
      await host.evaluate((element: TokenField) => element.selectionStart),
    ).toBe(5);
  },
);

test(
  'does nothing when its padding is pressed while disabled',
  { tag: '@mouse' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<style>
            slab-token-field::part(field) {
              padding: 2rem;
            }
          </style>
          <slab-token-field label="Label" disabled></slab-token-field>`,
    );

    await page.locator('[part~="field"]').click({ position: { x: 4, y: 4 } });

    await expect(page.getByRole('textbox')).not.toBeFocused();
  },
);

test(
  'closes when focus leaves',
  { tag: '@mouse' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<button>Button</button>
          <slab-token-field label="Label">
            <slab-option value="u1">Ann Lee</slab-option>
          </slab-token-field>`,
    );

    const host = page.locator('slab-token-field');

    await page.getByRole('textbox').pressSequentially('@a');
    await page.getByRole('button').click();

    await expect(page.getByRole('listbox')).toBeHidden();
    await expect(host).toHaveJSProperty('query', '');

    // Coming back doesn't open it, until something's typed.
    await page.getByRole('textbox').click();

    await expect(page.getByRole('listbox')).toBeHidden();

    await page.keyboard.type('n');

    await expect(page.getByRole('listbox')).toBeVisible();
  },
);
