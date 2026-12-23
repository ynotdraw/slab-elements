import { html } from 'lit';
import { expect, test } from './playwright/test.js';
import type Table from './table.js';
import type TableCell from './table.cell.js';

test('is accessible', { tag: '@accessibility' }, async ({ render, page }) => {
  await render(
    () =>
      html`<h2 id="caption">Pours</h2>

        <slab-table aria-labelledby="caption">
          <slab-table-head>
            <slab-table-row>
              <slab-table-column-header sortable sort="ascending">
                Slab
              </slab-table-column-header>
              <slab-table-column-header sortable
                >Yards</slab-table-column-header
              >
              <slab-table-column-header>Mix</slab-table-column-header>
            </slab-table-row>
          </slab-table-head>
          <slab-table-body>
            <slab-table-row>
              <slab-table-cell row-header>Driveway</slab-table-cell>
              <slab-table-cell>12</slab-table-cell>
              <slab-table-cell>4,000 psi</slab-table-cell>
            </slab-table-row>
            <slab-table-row>
              <slab-table-cell row-header>Patio</slab-table-cell>
              <slab-table-cell>8</slab-table-cell>
              <slab-table-cell>3,000 psi</slab-table-cell>
            </slab-table-row>
          </slab-table-body>
          <slab-table-foot>
            <slab-table-row>
              <slab-table-cell row-header>Total</slab-table-cell>
              <slab-table-cell>20</slab-table-cell>
              <slab-table-cell></slab-table-cell>
            </slab-table-row>
          </slab-table-foot>
        </slab-table>`,
  );

  await expect(page).toBeAccessible('slab-table');
});

test(
  'has a named table of row groups, rows, headers and cells',
  { tag: '@accessibility' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<h2 id="caption">Pours</h2>

          <slab-table aria-labelledby="caption">
            <slab-table-head>
              <slab-table-row>
                <slab-table-column-header sortable sort="ascending">
                  Slab
                </slab-table-column-header>
                <slab-table-column-header>Yards</slab-table-column-header>
              </slab-table-row>
            </slab-table-head>
            <slab-table-body>
              <slab-table-row>
                <slab-table-cell row-header>Driveway</slab-table-cell>
                <slab-table-cell>12</slab-table-cell>
              </slab-table-row>
            </slab-table-body>
            <slab-table-foot>
              <slab-table-row>
                <slab-table-cell row-header>Total</slab-table-cell>
                <slab-table-cell>12</slab-table-cell>
              </slab-table-row>
            </slab-table-foot>
          </slab-table>`,
    );

    await expect(page.locator('slab-table')).toMatchAriaSnapshot(`
      - table "Pours":
        - rowgroup:
          - row "Slab Yards":
            - columnheader "Slab":
              - button "Slab"
            - columnheader "Yards"
        - rowgroup:
          - row "Driveway 12":
            - rowheader "Driveway"
            - cell "12"
        - rowgroup:
          - row "Total 12":
            - rowheader "Total"
            - cell "12"
    `);

    await expect(
      page.getByRole('columnheader', { name: 'Slab' }),
    ).toHaveAttribute('aria-sort', 'ascending');

    await expect(
      page.getByRole('columnheader', { name: 'Yards' }),
    ).not.toHaveAttribute('aria-sort');
  },
);

test(
  'hides the sort indicator from screenreaders',
  { tag: '@accessibility' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-table aria-label="Pours">
          <slab-table-head>
            <slab-table-row>
              <slab-table-column-header sortable>
                Slab
                <span slot="sort-indicator">↕</span>
              </slab-table-column-header>
            </slab-table-row>
          </slab-table-head>
        </slab-table>`,
    );

    await expect(page.getByRole('button')).toHaveAccessibleName('Slab');
  },
);

test(
  'is accessible when `multiple`',
  { tag: '@accessibility' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-table aria-label="Pours" multiple>
          <slab-table-head>
            <slab-table-row>
              <slab-table-column-header sortable>Slab</slab-table-column-header>
              <slab-table-column-header>Yards</slab-table-column-header>
            </slab-table-row>
          </slab-table-head>
          <slab-table-body>
            <slab-table-row selected>
              <slab-table-cell row-header>Driveway</slab-table-cell>
              <slab-table-cell>12</slab-table-cell>
            </slab-table-row>
            <slab-table-row disabled>
              <slab-table-cell row-header>Patio</slab-table-cell>
              <slab-table-cell>8</slab-table-cell>
            </slab-table-row>
          </slab-table-body>
          <slab-table-foot>
            <slab-table-row>
              <slab-table-cell row-header>Total</slab-table-cell>
              <slab-table-cell>20</slab-table-cell>
            </slab-table-row>
          </slab-table-foot>
        </slab-table>`,
    );

    await expect(page).toBeAccessible('slab-table');
  },
);

test(
  'is accessible when `selectable`',
  { tag: '@accessibility' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-table aria-label="Pours" selectable>
          <slab-table-head>
            <slab-table-row>
              <slab-table-column-header>Slab</slab-table-column-header>
            </slab-table-row>
          </slab-table-head>
          <slab-table-body>
            <slab-table-row>
              <slab-table-cell row-header>Driveway</slab-table-cell>
            </slab-table-row>
          </slab-table-body>
        </slab-table>`,
    );

    await expect(page).toBeAccessible('slab-table');
  },
);

test(
  'has a check box in each row, named by its row header, and says which rows are selected',
  { tag: '@accessibility' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-table aria-label="Pours" multiple>
          <slab-table-head>
            <slab-table-row>
              <slab-table-column-header>Slab</slab-table-column-header>
              <slab-table-column-header>Yards</slab-table-column-header>
            </slab-table-row>
            <slab-table-row>
              <slab-table-column-header>Name</slab-table-column-header>
              <slab-table-column-header>Count</slab-table-column-header>
            </slab-table-row>
          </slab-table-head>
          <slab-table-body>
            <slab-table-row selected>
              <slab-table-cell>12</slab-table-cell>
              <slab-table-cell row-header>Driveway</slab-table-cell>
            </slab-table-row>
            <slab-table-row>
              <slab-table-cell>8</slab-table-cell>
              <slab-table-cell>Patio</slab-table-cell>
            </slab-table-row>
          </slab-table-body>
          <slab-table-foot>
            <slab-table-row>
              <slab-table-cell row-header>Total</slab-table-cell>
              <slab-table-cell>20</slab-table-cell>
            </slab-table-row>
          </slab-table-foot>
        </slab-table>`,
    );

    await expect(page.locator('slab-table')).toMatchAriaSnapshot(`
      - table "Pours":
        - rowgroup:
          - row "Select all Slab Yards":
            - columnheader "Select all":
              - checkbox "Select all" [checked=mixed]
            - columnheader "Slab"
            - columnheader "Yards"
          - row "Selection Name Count":
            - columnheader "Selection"
            - columnheader "Name"
            - columnheader "Count"
        - rowgroup:
          - row "Select Driveway 12 Driveway" [selected]:
            - cell "Select Driveway":
              - checkbox "Select Driveway" [checked]
            - cell "12"
            - rowheader "Driveway"
          - row "Select 8 8 Patio":
            - cell "Select 8":
              - checkbox "Select 8"
            - cell "8"
            - cell "Patio"
        - rowgroup:
          - row "Total 20":
            - cell
            - rowheader "Total"
            - cell "20"
    `);

    await expect(
      page.getByRole('row', { name: 'Total 20' }),
    ).not.toHaveAttribute('aria-selected');
  },
);

test(
  'names its check boxes with `select-all-label`, `selection-label` and `selectRowLabel`',
  { tag: '@accessibility' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-table
          aria-label="Pours"
          multiple
          select-all-label="Every pour"
          selection-label="Picked"
        >
          <slab-table-head>
            <slab-table-row>
              <slab-table-column-header>Slab</slab-table-column-header>
            </slab-table-row>
          </slab-table-head>
          <slab-table-body>
            <slab-table-row>
              <slab-table-cell row-header>Driveway</slab-table-cell>
            </slab-table-row>
          </slab-table-body>
        </slab-table>`,
    );

    const table = page.locator('slab-table');

    await expect(
      page.getByRole('checkbox', { name: 'Every pour' }),
    ).toBeVisible();

    await table.evaluate((table: Table) => {
      table.selectRowLabel = (row) => `Pick ${row}`;
      table.multiple = false;
      table.selectable = true;
    });

    await expect(
      page.getByRole('checkbox', { name: 'Pick Driveway' }),
    ).toBeVisible();

    await expect(
      page.getByRole('columnheader', { name: 'Picked' }),
    ).toBeVisible();

    // The name follows the row header's text.
    await page
      .locator('slab-table-cell')
      .evaluate((cell: TableCell) => (cell.textContent = 'Garage'));

    await expect(
      page.getByRole('checkbox', { name: 'Pick Garage' }),
    ).toBeVisible();
  },
);

test(
  'is accessible with resizable columns',
  { tag: '@accessibility' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-table aria-label="Pours">
          <slab-table-head>
            <slab-table-row>
              <slab-table-column-header resizable sortable width="120">
                Slab
              </slab-table-column-header>
              <slab-table-column-header resizable
                >Yards</slab-table-column-header
              >
            </slab-table-row>
          </slab-table-head>
          <slab-table-body>
            <slab-table-row>
              <slab-table-cell row-header>Driveway</slab-table-cell>
              <slab-table-cell>12</slab-table-cell>
            </slab-table-row>
          </slab-table-body>
        </slab-table>`,
    );

    await expect(page).toBeAccessible('slab-table');

    await expect(page.locator('slab-table')).toMatchAriaSnapshot(`
      - table "Pours":
        - rowgroup:
          - row:
            - columnheader:
              - button "Slab"
              - slider "Resize Slab"
            - columnheader:
              - text: Yards
              - slider "Resize Yards"
        - rowgroup:
          - row "Driveway 12":
            - rowheader "Driveway"
            - cell "12"
    `);

    await expect(
      page.getByRole('slider', { name: 'Resize Slab' }),
    ).toHaveAttribute('aria-valuetext', '120 pixels');
  },
);

test(
  'is accessible when virtual',
  { tag: '@accessibility' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<style>
            slab-table {
              block-size: 200px;
            }
          </style>

          <slab-table aria-label="Pours" multiple virtual>
            <slab-table-head>
              <slab-table-row>
                <slab-table-column-header>Slab</slab-table-column-header>
              </slab-table-row>
            </slab-table-head>
            <slab-table-body>
              ${Array.from({ length: 100 }, (_, index) => {
                return html`<slab-table-row>
                  <slab-table-cell>Pour ${index}</slab-table-cell>
                </slab-table-row>`;
              })}
            </slab-table-body>
          </slab-table>`,
    );

    await expect(page).toBeAccessible('slab-table');
  },
);

test(
  'gives its rows their positions when virtual',
  { tag: '@accessibility' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<style>
            slab-table {
              block-size: 200px;
            }

            slab-table-row {
              block-size: 20px;
            }
          </style>

          <slab-table aria-label="Pours" virtual>
            <slab-table-foot>
              <slab-table-row>
                <slab-table-cell>Total</slab-table-cell>
              </slab-table-row>
            </slab-table-foot>
            <slab-table-head>
              <slab-table-row>
                <slab-table-column-header>Slab</slab-table-column-header>
              </slab-table-row>
            </slab-table-head>
            <slab-table-body>
              ${Array.from({ length: 1000 }, (_, index) => {
                return html`<slab-table-row>
                  <slab-table-cell>Pour ${index}</slab-table-cell>
                </slab-table-row>`;
              })}
            </slab-table-body>
          </slab-table>`,
    );

    // Every row, the head and foot rows too, as a screenreader counts them.
    await expect(page.getByRole('table')).toHaveAttribute(
      'aria-rowcount',
      '1002',
    );

    // In the order they're laid out, head first and foot last, wherever they
    // are in the markup.
    await expect(
      page.getByRole('row', { name: 'Slab', exact: true }),
    ).toHaveAttribute('aria-rowindex', '1');

    await expect(
      page.getByRole('row', { name: 'Pour 0', exact: true }),
    ).toHaveAttribute('aria-rowindex', '2');

    await expect(
      page.getByRole('row', { name: 'Total', exact: true }),
    ).toHaveAttribute('aria-rowindex', '1002');

    await page.locator('[part="scroller"]').evaluate((element) => {
      element.scrollTop = 10_000;
    });

    await expect(
      page.getByRole('row', { name: 'Pour 500', exact: true }),
    ).toHaveAttribute('aria-rowindex', '502');
  },
);

test(
  'keeps the row focus is in when it is scrolled away from and virtual',
  { tag: '@accessibility' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<style>
            slab-table {
              block-size: 200px;
            }

            slab-table-row {
              block-size: 30px;
            }
          </style>

          <slab-table aria-label="Pours" virtual>
            <slab-table-body>
              ${Array.from({ length: 1000 }, (_, index) => {
                return html`<slab-table-row>
                  <slab-table-cell>Pour ${index}</slab-table-cell>
                  <slab-table-cell><button>Edit</button></slab-table-cell>
                </slab-table-row>`;
              })}
            </slab-table-body>
          </slab-table>
          <button>After</button>`,
    );

    const scroller = page.locator('[part="scroller"]');
    const row = page.getByRole('row', { name: 'Pour 0 Edit', exact: true });

    await row.getByRole('button').focus();
    await page.keyboard.press('Tab');

    // Focus moving within the Table, from one row to the next, follows.
    await expect(
      page
        .getByRole('row', { name: 'Pour 1 Edit', exact: true })
        .getByRole('button'),
    ).toBeFocused();

    await page.keyboard.press('Shift+Tab');

    await scroller.evaluate(async (element) => {
      // WebKit scrolls what's focused into view after its next layout rather
      // than as it's focused, which would scroll back to it. So that's waited
      // for first.
      await new Promise((resolve) => {
        requestAnimationFrame(() => requestAnimationFrame(resolve));
      });

      element.scrollTop = 15_000;
    });

    await expect(
      page.getByRole('cell', { name: 'Pour 500', exact: true }),
    ).toBeInViewport();

    // In the tree, and focused, but not seen.
    await expect(row.getByRole('button')).toBeFocused();
    expect(await row.boundingBox()).toMatchObject({ height: 1, width: 1 });

    // Once focus leaves the Table, the row's no longer kept.
    await page.getByRole('button', { name: 'After' }).focus();

    await scroller.evaluate((element) => {
      element.scrollTop = 9000;
    });

    await expect(row).toBeHidden();
  },
);

test(
  'is accessible while busy',
  { tag: '@accessibility' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-table aria-label="Pours" busy>
          <slab-table-body>
            <slab-table-row>
              <slab-table-cell>Driveway</slab-table-cell>
            </slab-table-row>
          </slab-table-body>
          <span slot="loading">Loading</span>
        </slab-table>`,
    );

    await expect(page).toBeAccessible('slab-table');

    // The loading slot is left out, since a table holds only rows.
    await expect(page.locator('slab-table')).toMatchAriaSnapshot(`
      - table "Pours":
        - rowgroup:
          - row "Driveway":
            - cell "Driveway"
    `);
  },
);

test(
  'is accessible when `reorderable`, with a column of handles',
  { tag: '@accessibility' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-table aria-label="Pours" reorderable>
          <slab-table-head>
            <slab-table-row>
              <slab-table-column-header>Name</slab-table-column-header>
            </slab-table-row>
          </slab-table-head>
          <slab-table-body>
            <slab-table-row>
              <slab-table-cell>Driveway</slab-table-cell>
            </slab-table-row>
            <slab-table-row disabled>
              <slab-table-cell>Patio</slab-table-cell>
            </slab-table-row>
          </slab-table-body>
          <slab-table-foot>
            <slab-table-row>
              <slab-table-cell>Two</slab-table-cell>
            </slab-table-row>
          </slab-table-foot>
        </slab-table>`,
    );

    await expect(page).toBeAccessible('slab-table');

    await expect(page.locator('slab-table')).toMatchAriaSnapshot(`
      - table "Pours":
        - rowgroup:
          - row "Reorder Name":
            - columnheader "Reorder"
            - columnheader "Name"
        - rowgroup:
          - row "Reorder Driveway Driveway":
            - cell "Reorder Driveway":
              - button "Reorder Driveway"
            - cell "Driveway"
          - row "Reorder Patio Patio":
            - cell "Reorder Patio":
              - button "Reorder Patio" [disabled]
            - cell "Patio"
        - rowgroup:
          - row "Two":
            - cell
            - cell "Two"
    `);

    const handle = page.getByRole('button', { name: 'Reorder Driveway' });

    await expect(handle).toHaveAccessibleDescription(
      'To move the row, hold Control or Command and Shift, and press the up or down arrow key.',
    );

    await page.locator('slab-table').evaluate((element: Table) => {
      element.instructionsLabel = 'Instructions';
      element.reorderLabel = 'Move';
      element.reorderRowLabel = (row) => `Move ${row}`;
    });

    await expect(
      page.getByRole('button', { name: 'Move Driveway' }),
    ).toHaveAccessibleDescription('Instructions');

    await expect(
      page.getByRole('columnheader', { name: 'Move', exact: true }),
    ).toBeAttached();

    await page.locator('slab-table').evaluate((element: Table) => {
      element.reorderable = false;
    });

    await expect(page.getByRole('button')).toHaveCount(0);
  },
);

test(
  'is accessible with rows that nest, and names each toggle button',
  { tag: '@accessibility' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-table aria-label="Files">
          <slab-table-head>
            <slab-table-row>
              <slab-table-column-header>Name</slab-table-column-header>
              <slab-table-column-header>Size</slab-table-column-header>
            </slab-table-row>
          </slab-table-head>
          <slab-table-body>
            <slab-table-row expanded>
              <slab-table-cell row-header>Documents</slab-table-cell>
              <slab-table-cell>—</slab-table-cell>
            </slab-table-row>
            <slab-table-row level="2">
              <slab-table-cell row-header>Taxes.pdf</slab-table-cell>
              <slab-table-cell>2 MB</slab-table-cell>
            </slab-table-row>
            <slab-table-row level="2">
              <slab-table-cell row-header>Photos</slab-table-cell>
              <slab-table-cell>—</slab-table-cell>
            </slab-table-row>
            <slab-table-row level="3">
              <slab-table-cell row-header>Beach.jpg</slab-table-cell>
              <slab-table-cell>4 MB</slab-table-cell>
            </slab-table-row>
          </slab-table-body>
        </slab-table>`,
    );

    await expect(page).toBeAccessible('slab-table');

    // ARIA has no level for a table's rows, so they have none.
    await expect(page.locator('slab-table')).toMatchAriaSnapshot(`
      - table "Files":
        - rowgroup:
          - row "Name Size":
            - columnheader "Name"
            - columnheader "Size"
        - rowgroup:
          - row "Expand Documents —":
            - rowheader "Expand Documents":
              - button "Expand" [expanded]
              - text: Documents
            - cell "—"
          - row "Taxes.pdf 2 MB":
            - rowheader "Taxes.pdf"
            - cell "2 MB"
          - row "Expand Photos —":
            - rowheader "Expand Photos":
              - button "Expand"
              - text: Photos
            - cell "—"
    `);
  },
);
