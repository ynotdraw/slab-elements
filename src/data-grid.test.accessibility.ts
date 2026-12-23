import { html } from 'lit';
import { expect, test } from './playwright/test.js';

test('is accessible', { tag: '@accessibility' }, async ({ render, page }) => {
  await render(
    () =>
      html`<h2 id="caption">Pours</h2>

        <slab-data-grid aria-labelledby="caption" multiple>
          <slab-table-head>
            <slab-table-row>
              <slab-table-column-header sortable sort="ascending">
                Slab
              </slab-table-column-header>
              <slab-table-column-header>Yards</slab-table-column-header>
              <slab-table-column-header>Actions</slab-table-column-header>
            </slab-table-row>
          </slab-table-head>
          <slab-table-body>
            <slab-table-row>
              <slab-table-cell row-header>Driveway</slab-table-cell>
              <slab-table-cell>12</slab-table-cell>
              <slab-table-cell>
                <button type="button">Edit</button>
              </slab-table-cell>
            </slab-table-row>
          </slab-table-body>
          <slab-table-foot>
            <slab-table-row>
              <slab-table-cell row-header>Total</slab-table-cell>
              <slab-table-cell>12</slab-table-cell>
              <slab-table-cell></slab-table-cell>
            </slab-table-row>
          </slab-table-foot>
        </slab-data-grid>`,
  );

  await expect(page).toBeAccessible('slab-data-grid');
});

test(
  'is a named, multiselectable grid of rows, headers and grid cells',
  { tag: '@accessibility' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-data-grid aria-label="Pours" multiple>
          <slab-table-head>
            <slab-table-row>
              <slab-table-column-header>Slab</slab-table-column-header>
              <slab-table-column-header>Yards</slab-table-column-header>
            </slab-table-row>
          </slab-table-head>
          <slab-table-body>
            <slab-table-row selected>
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
        </slab-data-grid>`,
    );

    const grid = page.locator('slab-data-grid');

    await expect(grid).toHaveAttribute('aria-multiselectable', 'true');

    await expect(grid).toMatchAriaSnapshot(`
      - grid "Pours":
        - rowgroup:
          - row "Select all Slab Yards":
            - columnheader "Select all":
              - checkbox "Select all" [checked]
            - columnheader "Slab"
            - columnheader "Yards"
        - rowgroup:
          - row "Select Driveway Driveway 12" [selected]:
            - gridcell "Select Driveway":
              - checkbox "Select Driveway" [checked]
            - rowheader "Driveway"
            - gridcell "12"
        - rowgroup:
          - row "Total 12":
            - gridcell
            - rowheader "Total"
            - gridcell "12"
    `);
  },
);

test(
  'is multiselectable only while it is `multiple`',
  { tag: '@accessibility' },
  async ({ render, page, removeAttribute }) => {
    await render(
      () =>
        html`<slab-data-grid aria-label="Pours" multiple>
          <slab-table-body>
            <slab-table-row>
              <slab-table-cell>Driveway</slab-table-cell>
            </slab-table-row>
          </slab-table-body>
        </slab-data-grid>`,
    );

    const grid = page.locator('slab-data-grid');

    await removeAttribute(grid, 'multiple');
    await expect(grid).not.toHaveAttribute('aria-multiselectable');
  },
);

test(
  'is accessible when virtual',
  { tag: '@accessibility' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<style>
            slab-data-grid {
              block-size: 200px;
            }
          </style>

          <slab-data-grid aria-label="Pours" multiple virtual>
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
          </slab-data-grid>`,
    );

    await expect(page).toBeAccessible('slab-data-grid');
  },
);

test(
  'is an accessible treegrid once its rows nest, whose rows say their level and whether they are expanded',
  { tag: '@accessibility' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-data-grid aria-label="Files">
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
            <slab-table-row>
              <slab-table-cell row-header>Notes.txt</slab-table-cell>
              <slab-table-cell>1 KB</slab-table-cell>
            </slab-table-row>
          </slab-table-body>
        </slab-data-grid>`,
    );

    await expect(page).toBeAccessible('slab-data-grid');

    // The toggle buttons are only for a pointer, since the rows say whether
    // they're expanded.
    await expect(page.locator('slab-data-grid')).toMatchAriaSnapshot(`
      - treegrid "Files":
        - rowgroup:
          - row "Name Size":
            - columnheader "Name"
            - columnheader "Size"
        - rowgroup:
          - row "Documents —" [expanded] [level=1]:
            - rowheader "Documents"
            - gridcell "—"
          - row "Taxes.pdf 2 MB" [level=2]:
            - rowheader "Taxes.pdf"
            - gridcell "2 MB"
          - row "Photos —" [level=2]:
            - rowheader "Photos"
            - gridcell "—"
          - row "Notes.txt 1 KB" [level=1]:
            - rowheader "Notes.txt"
            - gridcell "1 KB"
    `);

    const rows = page.locator('slab-table-body slab-table-row');

    await expect(rows.nth(1)).toHaveAttribute('aria-posinset', '1');
    await expect(rows.nth(1)).toHaveAttribute('aria-setsize', '2');
    await expect(rows.nth(2)).toHaveAttribute('aria-expanded', 'false');
    await expect(rows.nth(4)).toHaveAttribute('aria-posinset', '2');
    await expect(rows.nth(4)).not.toHaveAttribute('aria-expanded');
  },
);
