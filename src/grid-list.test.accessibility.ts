import { html } from 'lit';
import { expect, test } from './playwright/test.js';

test('is accessible', { tag: '@accessibility' }, async ({ render, page }) => {
  await render(
    () => html`
      <slab-grid-list label="Label" multiple>
        <slab-grid-list-item label="One" selected>
          One
          <button type="button">Edit</button>
          <a href="#one">Details</a>
        </slab-grid-list-item>
        <slab-grid-list-item disabled>Two</slab-grid-list-item>
        <slab-grid-list-item>Three</slab-grid-list-item>
      </slab-grid-list>
    `,
  );

  await expect(page).toBeAccessible('slab-grid-list');
});

test(
  'is accessible when rows can not be selected',
  { tag: '@accessibility' },
  async ({ render, page }) => {
    await render(
      () => html`
        <slab-grid-list label="Label">
          <slab-grid-list-item>One</slab-grid-list-item>
          <slab-grid-list-item>Two</slab-grid-list-item>
        </slab-grid-list>
      `,
    );

    await expect(page).toBeAccessible('slab-grid-list');
  },
);

test(
  'has a grid of rows, each with one cell',
  { tag: '@accessibility' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-grid-list label="Label" selectable>
          <slab-grid-list-item label="One" selected>
            One
            <button type="button">Edit</button>
          </slab-grid-list-item>
          <slab-grid-list-item disabled>Two</slab-grid-list-item>
        </slab-grid-list>`,
    );

    await expect(page.locator('slab-grid-list')).toMatchAriaSnapshot(`
      - grid "Label":
        - row "One" [selected]:
          - gridcell "One Edit":
            - button "Edit"
        - row "Two" [disabled]:
          - gridcell "Two"
    `);

    await expect(page.getByRole('grid')).not.toHaveAttribute(
      'aria-multiselectable',
    );
  },
);

test(
  'is multiselectable when `multiple`, and leaves rows unselected when rows can not be selected',
  { tag: '@accessibility' },
  async ({ render, page, setProperty }) => {
    await render(
      () =>
        html`<slab-grid-list label="Label" multiple>
          <slab-grid-list-item selected>One</slab-grid-list-item>
        </slab-grid-list>`,
    );

    const row = page.getByRole('row');

    await expect(page.getByRole('grid')).toHaveAttribute(
      'aria-multiselectable',
      'true',
    );

    await expect(row).toHaveAttribute('aria-selected', 'true');

    await setProperty(page.locator('slab-grid-list'), 'multiple', false);

    await expect(row).not.toHaveAttribute('aria-selected');
    await expect(row).toHaveJSProperty('selected', true);
  },
);

test(
  'is accessible when virtual',
  { tag: '@accessibility' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<style>
            slab-grid-list::part(grid) {
              block-size: 200px;
            }
          </style>

          <slab-grid-list label="Pours" multiple virtual>
            ${Array.from({ length: 100 }, (_, index) => {
              return html`<slab-grid-list-item label="Pour ${index}">
                Pour ${index}
                <button>Edit</button>
              </slab-grid-list-item>`;
            })}
          </slab-grid-list>`,
    );

    await expect(page).toBeAccessible('slab-grid-list');
  },
);

test(
  'gives its rows their positions when virtual',
  { tag: '@accessibility' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<style>
            slab-grid-list::part(grid) {
              block-size: 200px;
            }

            slab-grid-list-item {
              block-size: 20px;
            }
          </style>

          <slab-grid-list label="Pours" virtual>
            ${Array.from({ length: 1000 }, (_, index) => {
              return html`<slab-grid-list-item
                >Pour ${index}</slab-grid-list-item
              >`;
            })}
          </slab-grid-list>`,
    );

    const grid = page.getByRole('grid');

    // Every row, as a screenreader counts them.
    await expect(grid).toHaveAttribute('aria-rowcount', '1000');

    await expect(
      page.getByRole('row', { name: 'Pour 0', exact: true }),
    ).toHaveAttribute('aria-rowindex', '1');

    await grid.evaluate((element) => {
      element.scrollTop = 10_000;
    });

    await expect(
      page.getByRole('row', { name: 'Pour 500', exact: true }),
    ).toHaveAttribute('aria-rowindex', '501');
  },
);

test(
  'keeps the focused row when it is scrolled away from and virtual',
  { tag: '@accessibility' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<style>
            slab-grid-list::part(grid) {
              block-size: 200px;
            }

            slab-grid-list-item {
              block-size: 30px;
            }
          </style>

          <slab-grid-list label="Pours" virtual>
            ${Array.from({ length: 1000 }, (_, index) => {
              return html`<slab-grid-list-item
                >Pour ${index}</slab-grid-list-item
              >`;
            })}
          </slab-grid-list>`,
    );

    const grid = page.getByRole('grid');
    const row = page.getByRole('row', { name: 'Pour 1', exact: true });

    await page.keyboard.press('Tab');
    await page.keyboard.press('ArrowDown');
    await expect(row).toBeFocused();

    await grid.evaluate(async (element) => {
      // WebKit scrolls what's focused into view after its next layout rather
      // than as it's focused, which would scroll back to it. So that's waited
      // for first.
      await new Promise((resolve) => {
        requestAnimationFrame(() => requestAnimationFrame(resolve));
      });

      element.scrollTop = 15_000;
    });

    await expect(
      page.getByRole('row', { name: 'Pour 500', exact: true }),
    ).toBeInViewport();

    // In the tree, and focused, but not seen.
    await expect(row).toBeFocused();
    expect(await row.boundingBox()).toMatchObject({ height: 1, width: 1 });
  },
);

test(
  'is accessible when `reorderable`, and describes the grid with its keys',
  { tag: '@accessibility' },
  async ({ render, page }) => {
    await render(
      () => html`
        <slab-grid-list label="Label" reorderable>
          <slab-grid-list-item>One</slab-grid-list-item>
          <slab-grid-list-item>Two</slab-grid-list-item>
        </slab-grid-list>
      `,
    );

    await expect(page).toBeAccessible('slab-grid-list');

    await expect(page.locator('slab-grid-list')).toMatchAriaSnapshot(`
      - grid "Label":
        - row "One":
          - gridcell "One"
        - row "Two":
          - gridcell "Two"
    `);

    await expect(page.getByRole('grid')).toHaveAccessibleDescription(
      'To move the active item, hold Control or Command and Shift, and press the up or down arrow key.',
    );

    await page
      .locator('slab-grid-list')
      .evaluate((element: HTMLElement & { instructionsLabel: string }) => {
        element.instructionsLabel = 'Instructions';
      });

    await expect(page.getByRole('grid')).toHaveAccessibleDescription(
      'Instructions',
    );

    await page
      .locator('slab-grid-list')
      .evaluate((element: HTMLElement & { reorderable: boolean }) => {
        element.reorderable = false;
      });

    await expect(page.getByRole('grid')).toHaveAccessibleDescription('');
  },
);
