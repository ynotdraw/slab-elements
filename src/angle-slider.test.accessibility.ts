import { html } from 'lit';
import { expect, test } from './playwright/test.js';

test('is accessible', { tag: '@accessibility' }, async ({ render, page }) => {
  await render(
    () =>
      html`<slab-angle-slider label="Label">
        <div slot="description">Description</div>
      </slab-angle-slider>`,
  );

  await expect(page).toBeAccessible('slab-angle-slider');
});

test('label', { tag: '@accessibility' }, async ({ render, page }) => {
  await render(
    () =>
      html`<slab-angle-slider label="Label" value="120"></slab-angle-slider>`,
  );

  await expect(page.locator('slab-angle-slider')).toMatchAriaSnapshot(`
    - text: Label
    - slider "Label": /\\d+/
  `);
});

test(
  'reads its angle in degrees, from 0 to 359',
  { tag: '@accessibility' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-angle-slider label="Label" value="120"></slab-angle-slider>`,
    );

    const slider = page.getByRole('slider', { name: 'Label' });

    await expect(slider).toHaveAttribute('aria-valuetext', '120°');
    await expect(slider).toHaveAttribute('max', '359');
  },
);

test(
  'is described by its description',
  { tag: '@accessibility' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-angle-slider label="Label">
          <span slot="description">Description</span>
        </slab-angle-slider>`,
    );

    await expect(
      page.getByRole('slider', { name: 'Label' }),
    ).toHaveAccessibleDescription('Description');
  },
);

test(
  'is disabled when `disabled` is set',
  { tag: '@accessibility' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-angle-slider label="Label" disabled></slab-angle-slider>`,
    );

    await expect(page.getByRole('slider', { name: 'Label' })).toBeDisabled();
  },
);

test(
  'marks its input invalid once its validity is reported',
  { tag: '@accessibility' },
  async ({ callMethod, render, page }) => {
    await render(
      () => html`<slab-angle-slider label="Label"></slab-angle-slider>`,
    );

    const host = page.locator('slab-angle-slider');
    const slider = page.getByRole('slider', { name: 'Label' });

    await callMethod(host, 'setCustomValidity', 'Message');
    await expect(slider).toHaveAttribute('aria-invalid', 'false');

    await callMethod(host, 'reportValidity');
    await expect(slider).toHaveAttribute('aria-invalid', 'true');
    await expect(slider).toHaveAccessibleDescription('Message');
  },
);
