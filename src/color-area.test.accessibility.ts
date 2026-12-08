import { html } from 'lit';
import { expect, test } from './playwright/test.js';

test('is accessible', { tag: '@accessibility' }, async ({ render, page }) => {
  await render(
    () =>
      html`<slab-color-area label="Label">
        <div slot="description">Description</div>
      </slab-color-area>`,
  );

  await expect(page).toBeAccessible('slab-color-area');
});

test('label', { tag: '@accessibility' }, async ({ render, page }) => {
  await render(
    () =>
      html`<slab-color-area label="Label" value="#ff8080"></slab-color-area>`,
  );

  await expect(page.locator('slab-color-area')).toMatchAriaSnapshot(`
    - text: Label
    - slider "Label": /\\d+/
    - slider "Label Brightness": /\\d+/
  `);
});

test(
  'reads its saturation and brightness',
  { tag: '@accessibility' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-color-area label="Label" value="#ff8080"></slab-color-area>`,
    );

    await expect(
      page.getByRole('slider', { name: 'Label', exact: true }),
    ).toHaveAttribute('aria-valuetext', 'Saturation 50%, Brightness 100%');

    const brightness = page.getByRole('slider', { name: 'Label Brightness' });

    await expect(brightness).toHaveAttribute(
      'aria-valuetext',
      'Brightness 100%',
    );

    await expect(brightness).toHaveAttribute('tabindex', '-1');
  },
);

test(
  'saturation-label and brightness-label',
  { tag: '@accessibility' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-color-area
          label="Label"
          value="#ff8080"
          saturation-label="Chroma"
          brightness-label="Value"
        ></slab-color-area>`,
    );

    await expect(
      page.getByRole('slider', { name: 'Label', exact: true }),
    ).toHaveAttribute('aria-valuetext', 'Chroma 50%, Value 100%');

    await expect(
      page.getByRole('slider', { name: 'Label Value' }),
    ).toHaveAttribute('aria-valuetext', 'Value 100%');
  },
);

test(
  'is described by its description',
  { tag: '@accessibility' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-color-area label="Label">
          <span slot="description">Description</span>
        </slab-color-area>`,
    );

    await expect(
      page.getByRole('slider', { name: 'Label', exact: true }),
    ).toHaveAccessibleDescription('Description');
  },
);

test(
  'is disabled when `disabled` is set',
  { tag: '@accessibility' },
  async ({ render, page }) => {
    await render(
      () => html`<slab-color-area label="Label" disabled></slab-color-area>`,
    );

    await expect(
      page.getByRole('slider', { name: 'Label', exact: true }),
    ).toBeDisabled();
  },
);

test(
  'marks its input invalid once its validity is reported',
  { tag: '@accessibility' },
  async ({ callMethod, render, page }) => {
    await render(() => html`<slab-color-area label="Label"></slab-color-area>`);

    const host = page.locator('slab-color-area');
    const slider = page.getByRole('slider', { name: 'Label', exact: true });

    await callMethod(host, 'setCustomValidity', 'Message');
    await expect(slider).toHaveAttribute('aria-invalid', 'false');

    await callMethod(host, 'reportValidity');
    await expect(slider).toHaveAttribute('aria-invalid', 'true');
    await expect(slider).toHaveAccessibleDescription('Message');
  },
);
