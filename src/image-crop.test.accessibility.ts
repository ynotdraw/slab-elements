import { html } from 'lit';
import { expect, test } from './playwright/test.js';
import { quadrants } from './playwright/images.js';

test('is accessible', { tag: '@accessibility' }, async ({ render, page }) => {
  await render(
    ({ src }) =>
      html`<slab-image-crop alt="Quadrants" src=${src}></slab-image-crop>`,
    { src: quadrants },
  );

  await expect(page.getByRole('slider', { name: 'Crop area' })).toBeVisible();
  await expect(page).toBeAccessible('slab-image-crop');
});

test(
  'names its image, its area and its edges',
  { tag: '@accessibility' },
  async ({ render, page }) => {
    await render(
      ({ src }) =>
        html`<slab-image-crop alt="Quadrants" src=${src}></slab-image-crop>`,
      { src: quadrants },
    );

    // 400 by 200 pixels, so the area starts at 320 by 160, centered.
    await expect(page.locator('slab-image-crop')).toMatchAriaSnapshot(`
      - img "Quadrants"
      - slider "Crop area": "40"
      - slider "Top edge": "20"
      - slider "Right edge": "360"
      - slider "Bottom edge": "180"
      - slider "Left edge": "40"
    `);

    await expect(
      page.getByRole('slider', { name: 'Crop area' }),
    ).toHaveAttribute('aria-valuetext', '320 by 160 pixels, at 40, 20');
  },
);

test(
  'crop-label, top-label, right-label, bottom-label and left-label',
  { tag: '@accessibility' },
  async ({ render, page }) => {
    await render(
      ({ src }) =>
        html`<slab-image-crop
          alt="Quadrants"
          bottom-label="Bas"
          crop-label="Recadrage"
          left-label="Gauche"
          right-label="Droite"
          src=${src}
          top-label="Haut"
        ></slab-image-crop>`,
      { src: quadrants },
    );

    await expect(page.locator('slab-image-crop')).toMatchAriaSnapshot(`
      - img "Quadrants"
      - slider "Recadrage"
      - slider "Haut"
      - slider "Droite"
      - slider "Bas"
      - slider "Gauche"
    `);
  },
);

test(
  'reads its strings for the nearest lang',
  { tag: '@accessibility' },
  async ({ render, page }) => {
    await render(
      ({ src }) =>
        html`<slab-image-crop
          alt="Quadrants"
          lang="fr"
          src=${src}
        ></slab-image-crop>`,
      { src: quadrants },
    );

    await page.evaluate(async (path) => {
      const { registerStrings } = (await import(path)) as {
        registerStrings: (lang: string, strings: object) => void;
      };

      registerStrings('fr', {
        imageCropArea: 'Recadrage',
        imageCropPosition: (
          x: number,
          y: number,
          width: number,
          height: number,
        ) =>
          `${String(width)} sur ${String(height)} à ${String(x)}, ${String(y)}`,
      });
    }, '/src/strings.ts');

    await expect(
      page.getByRole('slider', { name: 'Recadrage' }),
    ).toHaveAttribute('aria-valuetext', '320 sur 160 à 40, 20');

    // English for what French leaves out.
    await expect(page.getByRole('slider', { name: 'Top edge' })).toBeVisible();
  },
);

test(
  'has nothing to focus until its image loads',
  { tag: '@accessibility' },
  async ({ render, page }) => {
    await render(
      () => html`<slab-image-crop alt="Nothing yet"></slab-image-crop>`,
    );

    await expect(page.locator('slab-image-crop')).toMatchAriaSnapshot(`
      - img "Nothing yet"
    `);
  },
);

test(
  'disables its inputs when `disabled` is set',
  { tag: '@accessibility' },
  async ({ render, page }) => {
    await render(
      ({ src }) =>
        html`<slab-image-crop
          alt="Quadrants"
          disabled
          src=${src}
        ></slab-image-crop>`,
      { src: quadrants },
    );

    for (const name of [
      'Crop area',
      'Top edge',
      'Right edge',
      'Bottom edge',
      'Left edge',
    ]) {
      await expect(page.getByRole('slider', { name })).toBeDisabled();
    }
  },
);
