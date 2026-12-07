import { html } from 'lit';
import { expect, test } from './playwright/test.js';

test('is accessible', { tag: '@accessibility' }, async ({ render, page }) => {
  await render(
    () =>
      html`<slab-color-slider label="Label">
        <div slot="description">Description</div>
      </slab-color-slider>`,
  );

  await expect(page).toBeAccessible('slab-color-slider');
});

test('label', { tag: '@accessibility' }, async ({ render, page }) => {
  await render(
    () =>
      html`<slab-color-slider
        label="Label"
        value="#00ff00"
      ></slab-color-slider>`,
  );

  await expect(page.locator('slab-color-slider')).toMatchAriaSnapshot(`
    - text: Label
    - slider "Label": /\\d+/
  `);
});

test(
  'reads hue in degrees and the other channels as percentages',
  { tag: '@accessibility' },
  async ({ render, page, setAttribute }) => {
    await render(
      () =>
        html`<slab-color-slider
          label="Label"
          value="#80ff8080"
        ></slab-color-slider>`,
    );

    const host = page.locator('slab-color-slider');
    const slider = page.getByRole('slider', { name: 'Label' });

    await expect(slider).toHaveAttribute('aria-valuetext', '120°');
    await expect(slider).toHaveAttribute('max', '360');

    await setAttribute(host, 'channel', 'saturation');
    await expect(slider).toHaveAttribute('aria-valuetext', '50%');
    await expect(slider).toHaveAttribute('max', '100');

    await setAttribute(host, 'channel', 'brightness');
    await expect(slider).toHaveAttribute('aria-valuetext', '100%');

    await setAttribute(host, 'channel', 'alpha');
    await expect(slider).toHaveAttribute('aria-valuetext', '50%');
  },
);

test(
  'is described by its description',
  { tag: '@accessibility' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-color-slider label="Label">
          <span slot="description">Description</span>
        </slab-color-slider>`,
    );

    await expect(page.getByRole('slider', { name: 'Label' })).toHaveAccessibleDescription(
      'Description',
    );
  },
);

test(
  'is disabled when `disabled` is set',
  { tag: '@accessibility' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-color-slider label="Label" disabled></slab-color-slider>`,
    );

    await expect(page.getByRole('slider', { name: 'Label' })).toBeDisabled();
  },
);

test(
  'marks its input invalid once its validity is reported',
  { tag: '@accessibility' },
  async ({ callMethod, render, page }) => {
    await render(
      () => html`<slab-color-slider label="Label"></slab-color-slider>`,
    );

    const host = page.locator('slab-color-slider');
    const slider = page.getByRole('slider', { name: 'Label' });

    await callMethod(host, 'setCustomValidity', 'Message');
    await expect(slider).toHaveAttribute('aria-invalid', 'false');

    await callMethod(host, 'reportValidity');
    await expect(slider).toHaveAttribute('aria-invalid', 'true');
    await expect(slider).toHaveAccessibleDescription('Message');
  },
);
