import { html } from 'lit';
import { expect, test } from './playwright/test.js';

test('is accessible', { tag: '@accessibility' }, async ({ render, page }) => {
  await render(
    () =>
      html`<slab-image-compare>
        <div slot="before">Before</div>
        <div slot="after">After</div>
      </slab-image-compare>`,
  );

  await expect(page).toBeAccessible('slab-image-compare');
});

test(
  'is accessible when disabled',
  { tag: '@accessibility' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-image-compare disabled orientation="horizontal">
          <div slot="before">Before</div>
          <div slot="after">After</div>
        </slab-image-compare>`,
    );

    await expect(page).toBeAccessible('slab-image-compare');
  },
);

test('has a slider', { tag: '@accessibility' }, async ({ render, page }) => {
  await render(
    () =>
      html`<slab-image-compare>
        <div slot="before">Before</div>
        <div slot="after">After</div>
      </slab-image-compare>`,
  );

  await expect(page.locator('slab-image-compare')).toMatchAriaSnapshot(`
    - text: Before After
    - slider "Divider"
  `);

  // Playwright's ARIA snapshots leave out a slider's value and orientation. A
  // vertical divider moves side to side, so its slider is horizontal.
  const slider = page.getByRole('slider');

  await expect(slider).toHaveAttribute('aria-orientation', 'horizontal');
  await expect(slider).toHaveAttribute('max', '100');
  await expect(slider).toHaveAttribute('min', '0');
  await expect(slider).toHaveAttribute('step', '5');
  await expect(slider).toHaveValue('50');
  await expect(slider).toHaveAttribute('aria-valuetext', '50%');
});

test('label="Label"', { tag: '@accessibility' }, async ({ render, page }) => {
  await render(
    () =>
      html`<slab-image-compare label="Label">
        <div slot="before">Before</div>
        <div slot="after">After</div>
      </slab-image-compare>`,
  );

  await expect(page.locator('slab-image-compare')).toMatchAriaSnapshot(`
    - text: Before After
    - slider "Label"
  `);
});

test(
  'names its slider in the language of its nearest `lang`',
  { tag: '@accessibility' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<div lang="fr">
          <slab-image-compare value="25">
            <div slot="before">Avant</div>
            <div slot="after">Après</div>
          </slab-image-compare>
        </div>`,
    );

    await page.evaluate(async (path) => {
      const { registerStrings } = (await import(path)) as {
        registerStrings: (lang: string, strings: object) => void;
      };

      registerStrings('fr', { imageCompareDivider: 'Séparateur' });
    }, '/src/strings.ts');

    const slider = page.getByRole('slider');

    await expect(slider).toHaveAccessibleName('Séparateur');

    // French puts a space before the percent sign.
    await expect(slider).toHaveAttribute('aria-valuetext', /^25\s%$/u);
  },
);

test(
  'orientation="horizontal"',
  { tag: '@accessibility' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-image-compare orientation="horizontal">
          <div slot="before">Before</div>
          <div slot="after">After</div>
        </slab-image-compare>`,
    );

    // A horizontal divider moves up and down, so its slider is vertical.
    await expect(page.getByRole('slider')).toHaveAttribute(
      'aria-orientation',
      'vertical',
    );
  },
);

test(
  'disabled=${true}',
  { tag: '@accessibility' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-image-compare disabled>
          <div slot="before">Before</div>
          <div slot="after">After</div>
        </slab-image-compare>`,
    );

    await expect(page.getByRole('slider')).toBeDisabled();
  },
);
