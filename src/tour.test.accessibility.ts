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
