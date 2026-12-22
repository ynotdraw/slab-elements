import { html } from 'lit';
import { expect, test } from './playwright/test.js';

test('is accessible', { tag: '@accessibility' }, async ({ render, page }) => {
  await render(
    () =>
      html`<slab-lightbox index="1" label="Photos" open>
        <img
          alt="A crane at dusk"
          height="40"
          src="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg'/%3E"
          width="60"
        />
        <img
          alt="A slab before the pour"
          height="40"
          src="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg'/%3E"
          width="60"
        />
        <img
          alt="The same slab after the pour"
          height="40"
          src="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg'/%3E"
          width="60"
        />
      </slab-lightbox>`,
  );

  await expect(page).toBeAccessible('slab-lightbox');

  await expect(page.locator('slab-lightbox')).toMatchAriaSnapshot(`
    - dialog "Photos":
      - text: Photos
      - button "Zoom out" [disabled]
      - button "Zoom in"
      - button "Close"
      - group "2 of 3":
        - img "A slab before the pour"
      - button "Previous image"
      - button "Next image"
  `);
});

test(
  'takes its buttons’ names and their icons',
  { tag: '@accessibility' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-lightbox
          close-label="Done"
          label="Photos"
          next-label="Forward"
          open
          previous-label="Back"
          zoom-in-label="Closer"
          zoom-out-label="Farther"
        >
          <div>One</div>
          <div>Two</div>
          <svg slot="close-icon" aria-hidden="true"></svg>
          <svg slot="next-icon" aria-hidden="true"></svg>
          <svg slot="previous-icon" aria-hidden="true"></svg>
          <svg slot="zoom-in-icon" aria-hidden="true"></svg>
          <svg slot="zoom-out-icon" aria-hidden="true"></svg>
        </slab-lightbox>`,
    );

    for (const name of ['Done', 'Forward', 'Back', 'Closer', 'Farther']) {
      await expect(
        page.getByRole('button', { name, exact: true }),
      ).toBeVisible();

      await expect(page.getByText(name, { exact: true })).toBeHidden();
    }
  },
);

test(
  'names its images with `slideLabel`',
  { tag: '@accessibility' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-lightbox label="Photos" open>
          <div>One</div>
          <div>Two</div>
        </slab-lightbox>`,
    );

    await page.locator('slab-lightbox').evaluate(
      (
        element: HTMLElement & {
          slideLabel: (index: number, total: number) => string;
        },
      ) => {
        element.slideLabel = (index, total) => `Photo ${index + 1} of ${total}`;
      },
    );

    await expect(page.getByTestId('current')).toHaveAccessibleName(
      'Photo 1 of 2',
    );

    await expect(page.locator('[part~="counter"]')).toHaveText('Photo 1 of 2');
  },
);

test(
  'speaks the language of its page',
  { tag: '@accessibility' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<div lang="fr">
          <slab-lightbox label="Photos" open>
            <div>Un</div>
            <div>Deux</div>
          </slab-lightbox>
        </div>`,
    );

    await page.evaluate(async (path) => {
      const { registerStrings } = (await import(path)) as {
        registerStrings: (lang: string, strings: object) => void;
      };

      registerStrings('fr', {
        lightboxClose: 'Fermer',
        lightboxSlide: (index: number, total: number) =>
          `${index + 1} sur ${total}`,
      });
    }, '/src/strings.ts');

    await expect(page.getByRole('button', { name: 'Fermer' })).toBeVisible();
    await expect(page.getByTestId('current')).toHaveAccessibleName('1 sur 2');
  },
);
