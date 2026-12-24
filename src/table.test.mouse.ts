import { html } from 'lit';
import { expect, test } from './playwright/test.js';
import type Table from './table.js';
import type TableColumnHeader from './table.column-header.js';
import secondFinger from './playwright/second-finger.js';

// A stand-in for `ariaNotify()`, since not every browser has one, and a real
// one can't be listened to.
async function listenForAnnouncements(page: import('@playwright/test').Page) {
  await page.evaluate(() => {
    const announcements: string[] = [];

    Object.assign(globalThis, { announcements });

    Object.defineProperty(Element.prototype, 'ariaNotify', {
      configurable: true,
      value(message: string) {
        announcements.push(message);
      },
    });
  });

  return () =>
    page.evaluate(
      () =>
        (globalThis as unknown as { announcements: string[] }).announcements,
    );
}

test(
  'sorts a column ascending, then descending, when its header is clicked',
  { tag: '@mouse' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-table aria-label="Pours">
          <slab-table-head>
            <slab-table-row>
              <slab-table-column-header id="slab" sortable>
                Slab
              </slab-table-column-header>
              <slab-table-column-header>Yards</slab-table-column-header>
            </slab-table-row>
          </slab-table-head>
        </slab-table>`,
    );

    const announcements = await listenForAnnouncements(page);
    const header = page.getByRole('columnheader', { name: 'Slab' });
    const button = page.getByRole('button', { name: 'Slab' });

    await expect(page.locator('slab-table')).toDispatchEvents(
      () => button.click(),
      [
        {
          type: 'sort',
          bubbles: true,
          cancelable: false,
          composed: true,
          target: 'slab',
        },
      ],
    );

    await expect(header).toHaveJSProperty('sort', 'ascending');
    await expect(header).toHaveAttribute('aria-sort', 'ascending');
    await expect(button).toBeFocused();

    await expect
      .poll(announcements)
      .toStrictEqual(['Sorted by Slab, ascending']);

    await button.click();
    await expect(header).toHaveJSProperty('sort', 'descending');
    await expect(header).toHaveAttribute('aria-sort', 'descending');

    await expect
      .poll(announcements)
      .toStrictEqual([
        'Sorted by Slab, ascending',
        'Sorted by Slab, descending',
      ]);

    await button.click();
    await expect(header).toHaveJSProperty('sort', 'ascending');
  },
);

test(
  'unsorts the other columns when one is sorted',
  { tag: '@mouse' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-table aria-label="Pours">
          <slab-table-head>
            <slab-table-row>
              <slab-table-column-header sortable sort="descending">
                Slab
              </slab-table-column-header>
              <slab-table-column-header sortable
                >Yards</slab-table-column-header
              >
            </slab-table-row>
          </slab-table-head>
        </slab-table>`,
    );

    const slab = page.getByRole('columnheader', { name: 'Slab' });
    const yards = page.getByRole('columnheader', { name: 'Yards' });

    // What "sort"'s listeners find.
    const sorts = await page.locator('slab-table').evaluate((table: Table) => {
      return new Promise<string[]>((resolve) => {
        table.addEventListener(
          'sort',
          () => {
            resolve(
              [...table.querySelectorAll('slab-table-column-header')].map(
                ({ sort }) => sort,
              ),
            );
          },
          { once: true },
        );

        table
          .querySelectorAll('slab-table-column-header')[1]
          ?.renderRoot.querySelector('button')
          ?.click();
      });
    });

    expect(sorts).toStrictEqual(['none', 'ascending']);
    await expect(slab).not.toHaveAttribute('aria-sort');
    await expect(yards).toHaveAttribute('aria-sort', 'ascending');

    await page.getByRole('button', { name: 'Slab' }).click();
    await expect(slab).toHaveJSProperty('sort', 'ascending');
    await expect(yards).toHaveJSProperty('sort', 'none');
  },
);

test(
  'leaves a nested Table’s columns alone, and its own to it',
  { tag: '@mouse' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-table aria-label="Outer">
          <slab-table-head>
            <slab-table-row>
              <slab-table-column-header sortable sort="ascending">
                Outer
              </slab-table-column-header>
            </slab-table-row>
          </slab-table-head>
          <slab-table-body>
            <slab-table-row>
              <slab-table-cell>
                <slab-table aria-label="Inner">
                  <slab-table-head>
                    <slab-table-row>
                      <slab-table-column-header sortable sort="ascending">
                        Inner
                      </slab-table-column-header>
                      <slab-table-column-header sortable>
                        Other
                      </slab-table-column-header>
                    </slab-table-row>
                  </slab-table-head>
                </slab-table>
              </slab-table-cell>
            </slab-table-row>
          </slab-table-body>
        </slab-table>`,
    );

    const outer = page.getByRole('columnheader', { name: 'Outer' });
    const inner = page.getByRole('columnheader', { name: 'Inner' });

    await page.getByRole('button', { name: 'Other' }).click();
    await expect(inner).toHaveJSProperty('sort', 'none');
    await expect(outer).toHaveJSProperty('sort', 'ascending');

    await page.getByRole('button', { name: 'Outer' }).click();
    await expect(outer).toHaveJSProperty('sort', 'descending');

    await expect(
      page.getByRole('columnheader', { name: 'Other' }),
    ).toHaveJSProperty('sort', 'ascending');
  },
);

test(
  'tells screenreaders how the column is sorted with `sortedLabel`',
  { tag: '@mouse' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-table aria-label="Pours">
          <slab-table-head>
            <slab-table-row>
              <slab-table-column-header sortable>
                <!-- A comment a framework left -->
                Slab <strong>name</strong>
                <span slot="sort-indicator">↕</span>
              </slab-table-column-header>
            </slab-table-row>
          </slab-table-head>
        </slab-table>`,
    );

    const announcements = await listenForAnnouncements(page);

    await page.getByRole('button').click();

    await expect
      .poll(announcements)
      .toStrictEqual(['Sorted by Slab name, ascending']);

    await page
      .locator('slab-table-column-header')
      .evaluate<void, void, TableColumnHeader>((header) => {
        header.sortedLabel = (column, sort) => `${column} ${sort}`;
      });

    await page.getByRole('button').click();

    await expect
      .poll(announcements)
      .toStrictEqual([
        'Sorted by Slab name, ascending',
        'Slab name descending',
      ]);
  },
);

test(
  'does not sort a column whose header is not sortable',
  { tag: '@mouse' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-table aria-label="Pours">
          <slab-table-head>
            <slab-table-row>
              <slab-table-column-header>Slab</slab-table-column-header>
            </slab-table-row>
          </slab-table-head>
        </slab-table>`,
    );

    const header = page.getByRole('columnheader');

    await expect(page.locator('slab-table')).not.toDispatchEvents(
      () => header.click(),
      [{ type: 'sort' }],
    );

    await expect(header).toHaveJSProperty('sort', 'none');
  },
);

test(
  'selects one row at a time when its check box is clicked when `selectable`',
  { tag: '@mouse' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-table aria-label="Pours" id="table" selectable>
          <slab-table-head>
            <slab-table-row>
              <slab-table-column-header>Slab</slab-table-column-header>
            </slab-table-row>
          </slab-table-head>
          <slab-table-body>
            <slab-table-row id="driveway">
              <slab-table-cell row-header>Driveway</slab-table-cell>
            </slab-table-row>
            <slab-table-row id="patio">
              <slab-table-cell row-header>Patio</slab-table-cell>
            </slab-table-row>
          </slab-table-body>
        </slab-table>`,
    );

    const table = page.locator('slab-table');
    const driveway = page.locator('#driveway');
    const patio = page.locator('#patio');

    const drivewayCheckbox = page.getByRole('checkbox', {
      name: 'Select Driveway',
    });

    const patioCheckbox = page.getByRole('checkbox', { name: 'Select Patio' });

    await expect(table).toDispatchEvents(
      () => drivewayCheckbox.click(),
      [
        {
          type: 'change',
          bubbles: true,
          cancelable: false,
          composed: true,
          target: 'table',
        },
      ],
    );

    await expect(driveway).toHaveJSProperty('selected', true);
    await expect(driveway).toHaveAttribute('aria-selected', 'true');
    await expect(drivewayCheckbox).toBeChecked();
    await expect(table).toHaveJSProperty('selectedRow.id', 'driveway');

    await patioCheckbox.click();
    await expect(patio).toHaveJSProperty('selected', true);
    await expect(driveway).toHaveJSProperty('selected', false);
    await expect(drivewayCheckbox).not.toBeChecked();

    // A check box, so it can be unchecked.
    await expect(table).toDispatchEvents(
      () => patioCheckbox.click(),
      [{ type: 'change' }],
    );

    await expect(patio).toHaveJSProperty('selected', false);
    await expect(table).toHaveJSProperty('selectedRow', null);
  },
);

test(
  'toggles rows when their check boxes are clicked when `multiple`, and selects every one with the head row’s',
  { tag: '@mouse' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-table aria-label="Pours" id="table" multiple>
          <slab-table-head>
            <slab-table-row>
              <slab-table-column-header>Slab</slab-table-column-header>
            </slab-table-row>
          </slab-table-head>
          <slab-table-body>
            <slab-table-row>
              <slab-table-cell row-header>Driveway</slab-table-cell>
            </slab-table-row>
            <slab-table-row>
              <slab-table-cell row-header>Patio</slab-table-cell>
            </slab-table-row>
            <slab-table-row disabled>
              <slab-table-cell row-header>Walkway</slab-table-cell>
            </slab-table-row>
          </slab-table-body>
        </slab-table>`,
    );

    const table = page.locator('slab-table');
    const all = page.getByRole('checkbox', { name: 'Select all' });
    const driveway = page.getByRole('checkbox', { name: 'Select Driveway' });
    const patio = page.getByRole('checkbox', { name: 'Select Patio' });
    const walkway = page.getByRole('checkbox', { name: 'Select Walkway' });

    await expect(walkway).toBeDisabled();
    await expect(all).toHaveJSProperty('indeterminate', false);

    await driveway.click();
    await patio.click();
    await driveway.click();

    await expect(driveway).not.toBeChecked();
    await expect(patio).toBeChecked();
    await expect(all).not.toBeChecked();
    await expect(all).toHaveJSProperty('indeterminate', true);

    await expect(table).toDispatchEvents(
      () => all.click(),
      [{ type: 'change', target: 'table' }],
    );

    await expect(driveway).toBeChecked();
    await expect(patio).toBeChecked();
    await expect(walkway).not.toBeChecked();
    await expect(all).toBeChecked();
    await expect(all).toHaveJSProperty('indeterminate', false);

    const selected = await table.evaluate((table: Table) =>
      table.selectedRows.map(({ textContent }) => textContent.trim()),
    );

    expect(selected).toStrictEqual(['Driveway', 'Patio']);

    await expect(table).toDispatchEvents(
      () => all.click(),
      [{ type: 'change' }],
    );

    await expect(driveway).not.toBeChecked();
    await expect(patio).not.toBeChecked();
    await expect(all).not.toBeChecked();
  },
);

test(
  'selects every row from the last one selected when a check box is clicked with Shift when `multiple`',
  { tag: '@mouse' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-table aria-label="Pours" multiple>
          <slab-table-body>
            <slab-table-row>
              <slab-table-cell>One</slab-table-cell>
            </slab-table-row>
            <slab-table-row>
              <slab-table-cell>Two</slab-table-cell>
            </slab-table-row>
            <slab-table-row disabled>
              <slab-table-cell>Three</slab-table-cell>
            </slab-table-row>
            <slab-table-row>
              <slab-table-cell>Four</slab-table-cell>
            </slab-table-row>
            <slab-table-row>
              <slab-table-cell>Five</slab-table-cell>
            </slab-table-row>
          </slab-table-body>
        </slab-table>`,
    );

    const table = page.locator('slab-table');

    const checkbox = (name: string) =>
      page.getByRole('checkbox', { name: `Select ${name}` });

    const selected = () =>
      table.evaluate((table: Table) =>
        table.selectedRows.map(({ textContent }) => textContent.trim()),
      );

    // Nothing selected yet to select from.
    await checkbox('Two').click({ modifiers: ['Shift'] });
    expect(await selected()).toStrictEqual(['Two']);

    await expect(table).toDispatchEvents(
      () => checkbox('Five').click({ modifiers: ['Shift'] }),
      [{ type: 'change' }],
    );

    expect(await selected()).toStrictEqual(['Two', 'Four', 'Five']);

    // Unchecking with Shift unchecks only that one.
    await checkbox('Four').click({ modifiers: ['Shift'] });
    expect(await selected()).toStrictEqual(['Two', 'Five']);

    // Upward, from the last one checked, Five.
    await checkbox('One').click({ modifiers: ['Shift'] });
    expect(await selected()).toStrictEqual(['One', 'Two', 'Four', 'Five']);

    // From only the one clicked, when the last one checked, One, is disabled.
    await checkbox('Two').click();
    await checkbox('Four').click();

    await table.evaluate((table: Table) => {
      const [one] = table.querySelectorAll('slab-table-row');

      if (one) {
        one.disabled = true;
      }
    });

    await checkbox('Four').click({ modifiers: ['Shift'] });
    expect(await selected()).toStrictEqual(['One', 'Four', 'Five']);
  },
);

test(
  'resizes a column when its resizer is dragged',
  { tag: '@mouse' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<style>
            slab-table-column-header::part(resizer) {
              inline-size: 10px;
            }
          </style>

          <slab-table aria-label="Pours">
            <slab-table-head>
              <slab-table-row>
                <slab-table-column-header
                  id="slab"
                  max-width="200"
                  resizable
                  width="100"
                >
                  Slab
                </slab-table-column-header>
                <slab-table-column-header>Yards</slab-table-column-header>
              </slab-table-row>
            </slab-table-head>
          </slab-table>`,
    );

    const table = page.locator('slab-table');
    const header = page.locator('#slab');
    const resizer = page.getByRole('slider', { name: 'Resize Slab' });
    const box = await header.boundingBox();

    if (!box) {
      throw new Error('No header box.');
    }

    const x = box.x + box.width - 5;
    const y = box.y + box.height / 2;

    await expect(table).toDispatchEvents(async () => {
      await page.mouse.move(x, y);
      await page.mouse.down();
      await page.mouse.move(x + 30, y);
    }, [{ type: 'resize', target: 'slab' }]);

    await expect(header).toHaveJSProperty('width', 130);

    expect(
      await header.evaluate((element) => element.matches(':state(resizing)')),
    ).toBe(true);

    // Focused, for the keyboard to pick up from, but with no focus ring.
    await expect(resizer).toBeFocused();

    await expect(header.locator('[part~="resizer"]')).toHaveAttribute(
      'part',
      'resizer',
    );

    // Past `max-width`.
    await page.mouse.move(x + 500, y);
    await expect(header).toHaveJSProperty('width', 200);

    await expect(table).toDispatchEvents(
      () => page.mouse.up(),
      [
        {
          type: 'resizeend',
          bubbles: true,
          cancelable: false,
          composed: true,
          target: 'slab',
        },
      ],
    );

    expect(
      await header.evaluate((element) => element.matches(':state(resizing)')),
    ).toBe(false);

    expect(
      await header.evaluate((element) => element.getBoundingClientRect().width),
    ).toBe(200);
  },
);

test(
  'dispatches no "resizeend" when its resizer is clicked without moving',
  { tag: '@mouse' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<style>
            slab-table-column-header::part(resizer) {
              inline-size: 10px;
            }
          </style>

          <slab-table aria-label="Pours">
            <slab-table-head>
              <slab-table-row>
                <slab-table-column-header resizable sortable width="100">
                  Slab
                </slab-table-column-header>
              </slab-table-row>
            </slab-table-head>
          </slab-table>`,
    );

    const header = page.getByRole('columnheader', { name: 'Slab' });
    const box = await header.boundingBox();

    if (!box) {
      throw new Error('No header box.');
    }

    await expect(page.locator('slab-table')).not.toDispatchEvents(async () => {
      await page.mouse.click(box.x + box.width - 5, box.y + box.height / 2);

      await page.mouse.click(box.x + box.width - 5, box.y + box.height / 2, {
        button: 'right',
      });
    }, [{ type: 'resizeend' }, { type: 'sort' }]);

    await expect(header).toHaveJSProperty('width', 100);
  },
);

test(
  'resizes a right-to-left column the other way when dragged',
  { tag: '@mouse' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<style>
            slab-table-column-header::part(resizer) {
              inline-size: 10px;
            }
          </style>

          <!-- Room to its left, as the pointer can't go off the page. -->
          <slab-table aria-label="Pours" dir="rtl" style="margin-inline: 100px">
            <slab-table-head>
              <slab-table-row>
                <slab-table-column-header resizable width="100">
                  Slab
                </slab-table-column-header>
              </slab-table-row>
            </slab-table-head>
          </slab-table>`,
    );

    const header = page.getByRole('columnheader', { name: 'Slab' });
    const box = await header.boundingBox();

    if (!box) {
      throw new Error('No header box.');
    }

    const y = box.y + box.height / 2;

    await page.mouse.move(box.x + 5, y);
    await page.mouse.down();
    await page.mouse.move(box.x - 25, y);
    await page.mouse.up();

    await expect(header).toHaveJSProperty('width', 130);
  },
);

const getOrder = (page: import('@playwright/test').Page) => {
  return page.locator('slab-table-body').evaluate((body) => {
    return [...body.children].map((row) => row.textContent.trim()).join(', ');
  });
};

// The middle of an element.
const getCenter = (locator: import('@playwright/test').Locator) => {
  return locator.evaluate((element) => {
    const { height, left, top, width } = element.getBoundingClientRect();
    return { x: left + width / 2, y: top + height / 2 };
  });
};

// A point on a row, `fraction` of the way down it.
const getPoint = (
  page: import('@playwright/test').Page,
  name: string | RegExp,
  fraction: number,
) => {
  return page.getByRole('row', { name }).evaluate((row, fraction) => {
    const { height, left, top, width } = row.getBoundingClientRect();
    return { x: left + width / 2, y: top + height * fraction };
  }, fraction);
};

test(
  'moves a body row before or after another when it is dragged there by its handle when `reorderable`',
  { tag: '@mouse' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-table aria-label="Pours" reorderable>
          <slab-table-body>
            <slab-table-row>
              <slab-table-cell>Driveway</slab-table-cell>
            </slab-table-row>
            <slab-table-row>
              <slab-table-cell>Patio</slab-table-cell>
            </slab-table-row>
            <slab-table-row disabled>
              <slab-table-cell>Steps</slab-table-cell>
            </slab-table-row>
          </slab-table-body>
        </slab-table>`,
    );

    const getAnnouncements = await listenForAnnouncements(page);

    const host = page.locator('slab-table');
    const driveway = page.getByRole('row', { name: 'Driveway' });
    const handle = page.getByRole('button', { name: 'Reorder Driveway' });
    const from = await getCenter(handle);

    await page.mouse.move(from.x, from.y);
    await page.mouse.down();

    const to = await getPoint(page, 'Patio', 0.8);
    await page.mouse.move(to.x, to.y, { steps: 5 });

    expect(
      await driveway.evaluate((element) => element.matches(':state(grabbed)')),
    ).toBe(true);

    expect(
      await page
        .getByRole('row', { name: 'Patio' })
        .evaluate((element) => element.matches(':state(drop-after)')),
    ).toBe(true);

    await expect(handle).toBeFocused();

    await expect(driveway).toDispatchEvents(
      () => page.mouse.up(),
      [{ type: 'move', bubbles: true, cancelable: false, composed: true }],
    );

    expect(await getOrder(page)).toBe('Patio, Driveway, Steps');

    await expect
      .poll(getAnnouncements)
      .toStrictEqual(['Driveway moved to position 2 of 3']);

    // Not by a row's Cells, and not by a disabled row's handle.
    const below = await getPoint(page, 'Steps', 0.9);

    for (const point of [
      await getPoint(page, 'Patio', 0.5),
      await getCenter(page.getByRole('button', { name: 'Reorder Steps' })),
    ]) {
      await page.mouse.move(point.x, point.y);
      await page.mouse.down();
      await page.mouse.move(below.x, below.y, { steps: 5 });

      await expect(host).not.toDispatchEvents(
        () => page.mouse.up(),
        [{ type: 'move' }],
      );
    }

    expect(await getOrder(page)).toBe('Patio, Driveway, Steps');
  },
);

test(
  'moves a nested body row with the rows in it, among the rows beside it, when it is dragged by its handle when `reorderable`',
  { tag: '@mouse' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-table aria-label="Files" reorderable>
          <slab-table-body>
            <slab-table-row>
              <slab-table-cell row-header>Alpha</slab-table-cell>
            </slab-table-row>
            <slab-table-row expanded>
              <slab-table-cell row-header>Docs</slab-table-cell>
            </slab-table-row>
            <slab-table-row level="2">
              <slab-table-cell row-header>Readme</slab-table-cell>
            </slab-table-row>
            <slab-table-row level="2">
              <slab-table-cell row-header>Guide</slab-table-cell>
            </slab-table-row>
            <slab-table-row>
              <slab-table-cell row-header>Zeta</slab-table-cell>
            </slab-table-row>
          </slab-table-body>
        </slab-table>`,
    );

    const getAnnouncements = await listenForAnnouncements(page);

    // After an expanded row is after the rows in it too, and is shown there.
    let from = await getCenter(
      page.getByRole('button', { name: 'Reorder Alpha' }),
    );

    await page.mouse.move(from.x, from.y);
    await page.mouse.down();

    let to = await getPoint(page, /Guide/, 0.9);
    await page.mouse.move(to.x, to.y, { steps: 5 });

    expect(
      await page
        .getByRole('row', { name: /Guide/ })
        .evaluate((element) => element.matches(':state(drop-after)')),
    ).toBe(true);

    await page.mouse.up();

    expect(await getOrder(page)).toBe('Docs, Readme, Guide, Alpha, Zeta');

    await expect
      .poll(getAnnouncements)
      .toStrictEqual(['Alpha moved to position 2 of 3']);

    // With the rows in it.
    from = await getCenter(page.getByRole('button', { name: 'Reorder Docs' }));

    await page.mouse.move(from.x, from.y);
    await page.mouse.down();

    to = await getPoint(page, /Zeta/, 0.9);
    await page.mouse.move(to.x, to.y, { steps: 5 });
    await page.mouse.up();

    expect(await getOrder(page)).toBe('Alpha, Zeta, Docs, Readme, Guide');
  },
);

test(
  'expands and collapses a row with its toggle button',
  { tag: '@mouse' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-table aria-label="Files">
          <slab-table-body>
            <slab-table-row>
              <slab-table-cell row-header>Documents</slab-table-cell>
            </slab-table-row>
            <slab-table-row level="2">
              <slab-table-cell row-header>Taxes.pdf</slab-table-cell>
            </slab-table-row>
          </slab-table-body>
        </slab-table>`,
    );

    const row = page.locator('slab-table-row').first();
    const button = page.getByRole('button', { name: 'Expand' });

    await expect(button).toHaveAttribute('aria-expanded', 'false');
    await expect(page.getByText('Taxes.pdf')).toBeHidden();

    await expect(row).toDispatchEvents(
      () => button.click(),
      [{ type: 'toggle', bubbles: true, cancelable: false, composed: true }],
    );

    await expect(row).toHaveJSProperty('expanded', true);
    await expect(button).toHaveAttribute('aria-expanded', 'true');
    await expect(page.getByText('Taxes.pdf')).toBeVisible();

    await button.click();

    await expect(row).toHaveJSProperty('expanded', false);
    await expect(page.getByText('Taxes.pdf')).toBeHidden();
  },
);

test(
  'keeps resizing to the finger that started it',
  { tag: '@mouse' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<style>
            slab-table-column-header::part(resizer) {
              inline-size: 10px;
            }
          </style>
          <slab-table aria-label="Label">
            <slab-table-head
              ><slab-table-row>
                <slab-table-column-header resizable width="100"
                  >Slab</slab-table-column-header
                >
              </slab-table-row></slab-table-head
            >
          </slab-table>`,
    );

    const header = page.locator('slab-table-column-header');
    const resizer = header.locator('[part~="resizer"]');
    const box = await resizer.boundingBox();
    const x = (box?.x ?? 0) + (box?.width ?? 0) / 2;
    const y = (box?.y ?? 0) + (box?.height ?? 0) / 2;

    await page.mouse.move(x, y);
    await page.mouse.down();
    await secondFinger(resizer, x + 100, y);
    await expect(header).toHaveJSProperty('width', 100);

    await page.mouse.move(x + 30, y);
    await page.mouse.up();
    await expect(header).toHaveJSProperty('width', 130);
  },
);
