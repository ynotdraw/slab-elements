import { html } from 'lit';
import { expect, test } from './playwright/test.js';

test('is accessible', { tag: '@accessibility' }, async ({ render, page }) => {
  await render(
    () =>
      html`<slab-table-of-contents>
          <a href="#one">One</a>
          <a href="#one-a">One A</a>
          <a href="#two">Two</a>
        </slab-table-of-contents>

        <main>
          <h1>Page</h1>
          <h2 id="one">One</h2>
          <h3 id="one-a">One A</h3>
          <h2 id="two">Two</h2>
        </main>`,
  );

  await expect(page).toBeAccessible('slab-table-of-contents');
});

test(
  'has a navigation with a list of links that follows the outline',
  { tag: '@accessibility' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-table-of-contents>
            <a href="#one">One</a>
            <a href="#one-a">One A</a>
            <a href="#two">Two</a>
          </slab-table-of-contents>

          <h2 id="one">One</h2>
          <h3 id="one-a">One A</h3>
          <h2 id="two">Two</h2>`,
    );

    await expect(page.locator('slab-table-of-contents')).toMatchAriaSnapshot(`
      - navigation "On this page":
        - list:
          - listitem:
            - link "One":
              - /url: "#one"
            - list:
              - listitem:
                - link "One A":
                  - /url: "#one-a"
          - listitem:
            - link "Two":
              - /url: "#two"
    `);
  },
);

test(
  'marks the current link with `aria-current`',
  { tag: '@accessibility' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-table-of-contents>
            <a href="#one">One</a>
            <a href="#two">Two</a>
          </slab-table-of-contents>

          <h2 id="one">One</h2>
          <h2 id="two">Two</h2>`,
    );

    await expect(page.getByRole('link', { name: 'One' })).toHaveAttribute(
      'aria-current',
      'true',
    );

    await expect(page.getByRole('link', { name: 'Two' })).not.toHaveAttribute(
      'aria-current',
    );
  },
);

test('label', { tag: '@accessibility' }, async ({ render, page }) => {
  await render(
    () =>
      html`<slab-table-of-contents label="Label">
        <a href="#one">One</a>
      </slab-table-of-contents>`,
  );

  await expect(page.locator('slab-table-of-contents')).toMatchAriaSnapshot(`
    - navigation "Label"
  `);
});
