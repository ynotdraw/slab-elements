import { html } from 'lit';
import { expect, test } from './playwright/test.js';

test('is accessible', { tag: '@accessibility' }, async ({ render, page }) => {
  await render(
    () =>
      html`<button id="anchor" type="button">Anchor</button>

        <slab-tour label="Tour" open>
          <slab-tour-step anchor="anchor" label="Welcome">
            <p>One</p>
          </slab-tour-step>
          <slab-tour-step>Two</slab-tour-step>
        </slab-tour>`,
  );

  await expect(page).toBeAccessible('slab-tour');
});

test('open=${false}', { tag: '@accessibility' }, async ({ render, page }) => {
  await render(
    () =>
      html`<slab-tour label="Tour">
        <slab-tour-step>One</slab-tour-step>
      </slab-tour>`,
  );

  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect(page.getByText('One', { exact: true })).toBeHidden();
});

test('open=${true}', { tag: '@accessibility' }, async ({ render, page }) => {
  await render(
    () =>
      html`<slab-tour label="Tour" open>
        <slab-tour-step label="Welcome"><p>One</p></slab-tour-step>
        <slab-tour-step>Two</slab-tour-step>
      </slab-tour>`,
  );

  await expect(page.locator('slab-tour')).toMatchAriaSnapshot(`
    - dialog "Welcome":
      - text: Welcome
      - paragraph: One
      - text: 1 of 2
      - button "Back" [disabled]
      - button "Next"
      - button "Close tour"
  `);
});

test(
  "is named by its own `label` when the step hasn't one",
  { tag: '@accessibility' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-tour label="Tour" index="1" open>
          <slab-tour-step label="Welcome">One</slab-tour-step>
          <slab-tour-step>Two</slab-tour-step>
        </slab-tour>`,
    );

    await expect(page.locator('slab-tour')).toMatchAriaSnapshot(`
      - dialog "Tour":
        - text: Two 2 of 2
        - button "Back"
        - button "Done"
        - button "Close tour"
    `);
  },
);

test(
  'names its close button by `close-label` when an icon is slotted',
  { tag: '@accessibility' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-tour label="Tour" close-label="Skip" open>
          <slab-tour-step>One</slab-tour-step>
          <svg slot="close-icon" viewBox="0 0 16 16" width="16" height="16">
            <path d="M3 3l10 10M13 3L3 13" stroke="currentColor" />
          </svg>
        </slab-tour>`,
    );

    await expect(page.getByRole('button', { name: 'Skip' })).toBeVisible();
    await expect(page.getByText('Skip')).toBeHidden();
    await expect(page).toBeAccessible('slab-tour');
  },
);

test(
  'names its Back, Next and Done buttons by their labels when icons are slotted',
  { tag: '@accessibility' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-tour
          label="Tour"
          back-label="Earlier"
          done-label="Finish"
          next-label="Later"
          open
        >
          <slab-tour-step>One</slab-tour-step>
          <slab-tour-step>Two</slab-tour-step>
          <svg slot="back-icon" viewBox="0 0 16 16" width="16" height="16">
            <path d="M3 8h10" stroke="currentColor" />
          </svg>
          <svg slot="next-icon" viewBox="0 0 16 16" width="16" height="16">
            <path d="M3 8h10" stroke="currentColor" />
          </svg>
          <svg slot="done-icon" viewBox="0 0 16 16" width="16" height="16">
            <path d="M3 8h10" stroke="currentColor" />
          </svg>
        </slab-tour>`,
    );

    await expect(page.getByRole('button', { name: 'Earlier' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Later' })).toBeVisible();
    await expect(page.getByText('Earlier')).toBeHidden();
    await expect(page.getByText('Later')).toBeHidden();

    await page.getByRole('button', { name: 'Later' }).click();
    await expect(page.getByRole('button', { name: 'Finish' })).toBeVisible();
    await expect(page.getByText('Finish')).toBeHidden();
    await expect(page).toBeAccessible('slab-tour');
  },
);
