import { html } from 'lit';
import { viteUrl } from './playwright/constants.js';
import { expect, test } from './playwright/test.js';
import type TableRow from './table.row.js';
import type TableBody from './table.body.js';
import type Table from './table.js';

test('defines itself', { tag: '@miscellaneous' }, async ({ render, page }) => {
  await render(
    () =>
      html`<slab-table aria-label="Pours">
        <slab-table-head>
          <slab-table-row>
            <slab-table-column-header>Slab</slab-table-column-header>
          </slab-table-row>
        </slab-table-head>
        <slab-table-body>
          <slab-table-row>
            <slab-table-cell>Driveway</slab-table-cell>
          </slab-table-row>
        </slab-table-body>
        <slab-table-foot>
          <slab-table-row>
            <slab-table-cell>Total</slab-table-cell>
          </slab-table-row>
        </slab-table-foot>
      </slab-table>`,
  );

  for (const name of [
    'slab-table',
    'slab-table-head',
    'slab-table-body',
    'slab-table-foot',
    'slab-table-row',
    'slab-table-column-header',
    'slab-table-cell',
  ]) {
    await expect(page.locator(name).first()).toBeInTheCustomElementRegistry(
      name,
    );
  }
});

test(
  'lines up its columns like a native table',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-table aria-label="Pours">
          <slab-table-foot>
            <slab-table-row>
              <slab-table-cell>Total</slab-table-cell>
              <slab-table-cell>20</slab-table-cell>
            </slab-table-row>
          </slab-table-foot>
          <slab-table-body>
            <slab-table-row>
              <slab-table-cell>A much longer name</slab-table-cell>
              <slab-table-cell>12</slab-table-cell>
            </slab-table-row>
          </slab-table-body>
          <slab-table-head>
            <slab-table-row>
              <slab-table-column-header>Slab</slab-table-column-header>
              <slab-table-column-header sortable>
                Yards
              </slab-table-column-header>
            </slab-table-row>
          </slab-table-head>
        </slab-table>`,
    );

    const header = await page
      .getByRole('columnheader', { name: 'Yards' })
      .boundingBox();

    const body = await page.getByRole('cell', { name: '12' }).boundingBox();

    const foot = await page.getByRole('cell', { name: '20' }).boundingBox();

    expect(body?.x).toBe(header?.x);
    expect(body?.width).toBe(header?.width);
    expect(foot?.x).toBe(header?.x);

    // The head goes first and the foot last, wherever they are in the markup.
    expect(header?.y).toBeLessThan(body?.y ?? 0);
    expect(body?.y).toBeLessThan(foot?.y ?? 0);
  },
);

test(
  'makes a Cell a row header with `row-header`',
  { tag: '@miscellaneous' },
  async ({ render, page, setAttribute, removeAttribute }) => {
    await render(
      () =>
        html`<slab-table aria-label="Pours">
          <slab-table-body>
            <slab-table-row>
              <slab-table-cell>Driveway</slab-table-cell>
            </slab-table-row>
          </slab-table-body>
        </slab-table>`,
    );

    const cell = page.locator('slab-table-cell');

    await expect(cell).toHaveAttribute('role', 'cell');

    await setAttribute(cell, 'row-header', '');
    await expect(cell).toHaveAttribute('role', 'rowheader');

    await removeAttribute(cell, 'row-header');
    await expect(cell).toHaveAttribute('role', 'cell');
  },
);

test(
  'follows `sort` with `aria-sort` and states',
  { tag: '@miscellaneous' },
  async ({ render, page, setAttribute }) => {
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

    const header = page.locator('slab-table-column-header');

    const getStates = () =>
      header.evaluate((element) => {
        return ['ascending', 'descending', 'sortable'].filter((state) => {
          return element.matches(`:state(${state})`);
        });
      });

    expect(await getStates()).toStrictEqual([]);
    await expect(header).not.toHaveAttribute('aria-sort');
    await expect(header.locator('button')).toHaveCount(0);

    // A Table can start out sorted by a column the user can't sort by.
    await setAttribute(header, 'sort', 'descending');
    expect(await getStates()).toStrictEqual(['descending']);
    await expect(header).toHaveAttribute('aria-sort', 'descending');

    await setAttribute(header, 'sortable', '');
    await setAttribute(header, 'sort', 'ascending');
    expect(await getStates()).toStrictEqual(['ascending', 'sortable']);
    await expect(header).toHaveAttribute('aria-sort', 'ascending');
    await expect(header.locator('[part~="sort-button"]')).toHaveCount(1);

    await setAttribute(header, 'sort', 'none');
    expect(await getStates()).toStrictEqual(['sortable']);
    await expect(header).not.toHaveAttribute('aria-sort');
  },
);

test(
  'has only its own Column Headers as `columnHeaders`',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-table aria-label="Outer">
          <slab-table-head>
            <slab-table-row>
              <slab-table-column-header>Outer</slab-table-column-header>
            </slab-table-row>
          </slab-table-head>
          <slab-table-body>
            <slab-table-row>
              <slab-table-cell>
                <slab-table aria-label="Inner">
                  <slab-table-head>
                    <slab-table-row>
                      <slab-table-column-header>Inner</slab-table-column-header>
                    </slab-table-row>
                  </slab-table-head>
                </slab-table>
              </slab-table-cell>
            </slab-table-row>
          </slab-table-body>
        </slab-table>`,
    );

    const getColumnHeaders = (label: string) =>
      page
        .getByRole('table', { name: label })
        .evaluate<string[], void, Table>((table) =>
          table.columnHeaders.map(({ textContent }) => textContent.trim()),
        );

    expect(await getColumnHeaders('Outer')).toStrictEqual(['Outer']);
    expect(await getColumnHeaders('Inner')).toStrictEqual(['Inner']);
  },
);

test(
  'selects one row at a time when `selected` is set, without dispatching "change"',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-table aria-label="Pours" selectable>
          <slab-table-body>
            <slab-table-row id="one" selected>
              <slab-table-cell>One</slab-table-cell>
            </slab-table-row>
            <slab-table-row id="two">
              <slab-table-cell>Two</slab-table-cell>
            </slab-table-row>
          </slab-table-body>
        </slab-table>`,
    );

    const table = page.locator('slab-table');
    const one = page.locator('#one');
    const two = page.locator('#two');

    await expect(one).toHaveJSProperty('selected', true);

    await expect(table).not.toDispatchEvents(
      () =>
        two.evaluate((row: TableRow) => {
          row.selected = true;
        }),
      [{ type: 'change' }],
    );

    await expect(one).toHaveJSProperty('selected', false);
    await expect(two).toHaveJSProperty('selected', true);
    await expect(two).toHaveAttribute('aria-selected', 'true');
    await expect(one).toHaveAttribute('aria-selected', 'false');
  },
);

test(
  'keeps the last selected row when it stops being `multiple`',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-table aria-label="Pours" multiple selectable>
          <slab-table-body>
            <slab-table-row selected>
              <slab-table-cell>One</slab-table-cell>
            </slab-table-row>
            <slab-table-row selected>
              <slab-table-cell>Two</slab-table-cell>
            </slab-table-row>
          </slab-table-body>
        </slab-table>`,
    );

    const table = page.locator('slab-table');

    const selected = () =>
      table.evaluate((table: Table) =>
        table.selectedRows.map(({ textContent }) => textContent.trim()),
      );

    expect(await selected()).toStrictEqual(['One', 'Two']);

    await table.evaluate((table: Table) => {
      table.multiple = false;
    });

    await expect.poll(selected).toStrictEqual(['Two']);

    // With nothing selected, there's nothing to keep.
    await table.evaluate(async (table: Table) => {
      table.multiple = true;
      await table.updateComplete;

      for (const row of table.selectedRows) {
        row.selected = false;
      }

      await table.updateComplete;
      table.multiple = false;
    });

    await expect.poll(selected).toStrictEqual([]);
  },
);

test(
  'takes its check boxes away when it stops being selectable',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-table aria-label="Pours" multiple>
          <slab-table-head>
            <slab-table-row>
              <slab-table-column-header>Slab</slab-table-column-header>
            </slab-table-row>
          </slab-table-head>
          <slab-table-body>
            <slab-table-row selected>
              <slab-table-cell>One</slab-table-cell>
            </slab-table-row>
          </slab-table-body>
        </slab-table>`,
    );

    const table = page.locator('slab-table');
    const row = page.locator('slab-table-body slab-table-row');

    await expect(page.getByRole('checkbox')).toHaveCount(2);
    await expect(row).toHaveAttribute('aria-selected', 'true');
    await expect(row).toHaveJSProperty('selectable', true);

    await table.evaluate((table: Table) => {
      table.multiple = false;
    });

    await expect(page.getByRole('checkbox')).toHaveCount(0);
    await expect(row).not.toHaveAttribute('aria-selected');
    await expect(row).toHaveJSProperty('selectable', false);

    // It's still selected, for when the Table can select again.
    await expect(row).toHaveJSProperty('selected', true);
  },
);

test(
  'gives rows added later check boxes, and keeps the head row’s current',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-table aria-label="Pours" multiple>
          <slab-table-head>
            <slab-table-row>
              <slab-table-column-header>Slab</slab-table-column-header>
            </slab-table-row>
          </slab-table-head>
          <slab-table-body>
            <slab-table-row selected>
              <slab-table-cell>One</slab-table-cell>
            </slab-table-row>
          </slab-table-body>
        </slab-table>`,
    );

    const all = page.getByRole('checkbox', { name: 'Select all' });

    await expect(all).toBeChecked();

    await page.locator('slab-table-body').evaluate((body: TableBody) => {
      const row = document.createElement('slab-table-row');
      const cell = document.createElement('slab-table-cell');

      cell.textContent = 'Two';
      row.append(cell);
      body.append(row);

      // No Cells, so its check box is named "Select" alone.
      body.append(document.createElement('slab-table-row'));
    });

    await expect(
      page.getByRole('checkbox', { name: 'Select Two' }),
    ).not.toBeChecked();

    await expect(
      page.getByRole('checkbox', { name: 'Select', exact: true }),
    ).toBeVisible();

    await expect(all).toHaveJSProperty('indeterminate', true);

    await page.locator('slab-table-body').evaluate((body: TableBody) => {
      body.replaceChildren();
    });

    // No rows left to select.
    await expect(all).toBeDisabled();
    await expect(all).not.toBeChecked();
    await expect(all).toHaveJSProperty('indeterminate', false);

    // Moved elsewhere on the page, it still keeps up.
    await page.locator('slab-table').evaluate((table: Table) => {
      document.body.append(table);

      const row = document.createElement('slab-table-row');

      row.selected = true;
      table.querySelector('slab-table-body')?.append(row);
    });

    await expect(all).toBeChecked();
  },
);

test(
  'leaves a nested Table’s rows alone, and its own to it',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-table aria-label="Outer" id="outer-table" multiple>
          <slab-table-head>
            <slab-table-row>
              <slab-table-column-header>Outer</slab-table-column-header>
            </slab-table-row>
          </slab-table-head>
          <slab-table-body>
            <slab-table-row id="outer">
              <slab-table-cell row-header>Outer row</slab-table-cell>
              <slab-table-cell>
                <slab-table aria-label="Inner" id="inner-table" multiple>
                  <slab-table-head>
                    <slab-table-row>
                      <slab-table-column-header>Inner</slab-table-column-header>
                    </slab-table-row>
                  </slab-table-head>
                  <slab-table-body>
                    <slab-table-row id="inner">
                      <slab-table-cell row-header>Inner row</slab-table-cell>
                    </slab-table-row>
                  </slab-table-body>
                </slab-table>
              </slab-table-cell>
            </slab-table-row>
          </slab-table-body>
        </slab-table>`,
    );

    const outer = page.locator('slab-table[aria-label="Outer"]');
    const inner = page.locator('slab-table[aria-label="Inner"]');

    // The inner Table's alone.
    await expect(outer).toDispatchEvents(
      () => page.getByRole('checkbox', { name: 'Select Inner row' }).click(),
      [{ type: 'change', target: 'inner-table' }],
    );

    await expect(page.locator('#inner')).toHaveJSProperty('selected', true);
    await expect(page.locator('#outer')).toHaveJSProperty('selected', false);

    await page.getByRole('checkbox', { name: 'Select all' }).nth(1).click();

    await expect(page.locator('#outer')).toHaveJSProperty('selected', false);

    await page.getByRole('checkbox', { name: 'Select all' }).first().click();

    await expect(page.locator('#outer')).toHaveJSProperty('selected', true);

    const selected = await outer.evaluate((table: Table) =>
      table.selectedRows.map(({ id }) => id),
    );

    expect(selected).toStrictEqual(['outer']);
    await expect(inner).toHaveJSProperty('selectedRows.length', 0);
  },
);

test(
  'keeps its check boxes’ "input" in their rows',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-table aria-label="Pours" multiple>
          <slab-table-head>
            <slab-table-row>
              <slab-table-column-header>Slab</slab-table-column-header>
            </slab-table-row>
          </slab-table-head>
          <slab-table-body>
            <slab-table-row>
              <slab-table-cell>One</slab-table-cell>
            </slab-table-row>
          </slab-table-body>
        </slab-table>`,
    );

    const table = page.locator('slab-table');

    await expect(table).not.toDispatchEvents(
      () => page.getByRole('checkbox', { name: 'Select One' }).click(),
      [{ type: 'input' }],
    );

    await expect(table).not.toDispatchEvents(
      () => page.getByRole('checkbox', { name: 'Select all' }).click(),
      [{ type: 'input' }],
    );
  },
);

test(
  'puts check boxes in rows whose Head or Body is defined after them',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    // A page that loads each element's definition as it needs it, as the docs
    // site does, can define a Table's rows before their Head and Body. The
    // undefined tags here stand in for a Head and Body still loading.
    await render(
      () =>
        html`<slab-table aria-label="Pours" multiple>
          <late-table-head>
            <slab-table-row>
              <slab-table-column-header>Slab</slab-table-column-header>
            </slab-table-row>
          </late-table-head>
          <late-table-body>
            <slab-table-row>
              <slab-table-cell row-header>Garage</slab-table-cell>
            </slab-table-row>
          </late-table-body>
        </slab-table>`,
    );

    await expect(page.getByRole('checkbox')).toHaveCount(0);

    await page.evaluate(() => {
      const TableHead = customElements.get('slab-table-head');
      const TableBody = customElements.get('slab-table-body');

      if (TableHead && TableBody) {
        customElements.define('late-table-body', class extends TableBody {});
        customElements.define('late-table-head', class extends TableHead {});
      }
    });

    await expect(
      page.getByRole('checkbox', { name: 'Select Garage' }),
    ).toBeVisible();

    await expect(
      page.getByRole('checkbox', { name: 'Select all' }),
    ).toBeVisible();
  },
);

test(
  'lays its column out at `width`, kept between `min-width` and `max-width`',
  { tag: '@miscellaneous' },
  async ({ render, page, setProperty }) => {
    await render(
      () =>
        html`<slab-table aria-label="Pours">
          <slab-table-head>
            <slab-table-row>
              <slab-table-column-header id="slab" width="150">
                Slab
              </slab-table-column-header>
              <slab-table-column-header>Yards</slab-table-column-header>
            </slab-table-row>
          </slab-table-head>
          <slab-table-body>
            <slab-table-row>
              <slab-table-cell>Driveway</slab-table-cell>
              <slab-table-cell>12</slab-table-cell>
            </slab-table-row>
          </slab-table-body>
        </slab-table>`,
    );

    const header = page.locator('#slab');
    const cell = page.getByRole('cell', { name: 'Driveway' });

    // Not resizable, so no resizer, but `width` still sizes the column.
    await expect(page.getByRole('slider')).toHaveCount(0);

    expect(
      await header.evaluate((element) => element.getBoundingClientRect().width),
    ).toBe(150);

    expect(
      await cell.evaluate((element) => element.getBoundingClientRect().width),
    ).toBe(150);

    await expect(page.locator('slab-table')).not.toDispatchEvents(async () => {
      await setProperty(header, 'width', 10);
    }, [{ type: 'resize' }, { type: 'resizeend' }]);

    // `min-width` is 50 unless it's set.
    await expect(header).toHaveJSProperty('width', 50);

    await setProperty(header, 'maxWidth', 120);
    await setProperty(header, 'width', 500);
    await expect(header).toHaveJSProperty('width', 120);
    await expect(header).toHaveAttribute('width', '120');

    // Back to the width its content needs.
    await setProperty(header, 'width', undefined);

    expect(
      await header.evaluate((element) => element.getBoundingClientRect().width),
    ).toBeLessThan(120);
  },
);

test(
  'says how wide its column is laid out, even where content makes it wider than `width`',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-table aria-label="Pours">
          <slab-table-head>
            <slab-table-row>
              <slab-table-column-header resizable width="50">
                Slab
              </slab-table-column-header>
            </slab-table-row>
          </slab-table-head>
          <slab-table-body>
            <slab-table-row>
              <slab-table-cell>
                <div style="inline-size: 200px">Driveway</div>
              </slab-table-cell>
            </slab-table-row>
          </slab-table-body>
        </slab-table>`,
    );

    const resizer = page.getByRole('slider', { name: 'Resize Slab' });

    await expect(resizer).toHaveAttribute('aria-valuetext', '200 pixels');
    await expect(resizer).toHaveValue('200');

    // From where it's laid out, not from `width`.
    await resizer.focus();
    await page.keyboard.press('ArrowRight');

    await expect(
      page.getByRole('columnheader', { name: 'Slab' }),
    ).toHaveJSProperty('width', 210);
  },
);

test(
  'resizes its column when a screenreader adjusts its resizer',
  { tag: '@miscellaneous' },
  async ({ render, page, setProperty }) => {
    await render(
      () =>
        html`<slab-table aria-label="Pours">
          <slab-table-head>
            <slab-table-row>
              <slab-table-column-header id="slab" resizable width="100">
                Slab
              </slab-table-column-header>
            </slab-table-row>
          </slab-table-head>
        </slab-table>`,
    );

    const header = page.locator('#slab');
    const slider = page.getByRole('slider', { name: 'Resize Slab' });

    // What a screenreader on a phone does after a swipe up: steps the input
    // and dispatches "input", with no key events.
    const swipeUp = () => {
      return slider.evaluate((element: HTMLInputElement) => {
        element.stepUp();

        element.dispatchEvent(
          new Event('input', { bubbles: true, composed: true }),
        );
      });
    };

    // Its input's "input" stays in it.
    await expect(page.locator('slab-table')).toDispatchEvents(swipeUp, [
      { type: 'resize', target: 'slab' },
      { type: 'resizeend', target: 'slab' },
    ]);

    await expect(header).toHaveJSProperty('width', 110);

    await setProperty(header, 'maxWidth', 120);
    await swipeUp();
    await swipeUp();

    // Kept to `max-width`.
    await expect(header).toHaveJSProperty('width', 120);
    await expect(slider).toHaveValue('120');
  },
);

// Safari on iOS can scroll the page while the resizer is dragged, despite
// `touch-action: none`, unless "touchstart" is canceled. A plain event stands
// in for a touch, since not every browser here has `TouchEvent`.
test(
  'cancels "touchstart" on its resizer so dragging does not scroll the page',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-table aria-label="Pours">
          <slab-table-head>
            <slab-table-row>
              <slab-table-column-header resizable
                >Slab</slab-table-column-header
              >
            </slab-table-row>
          </slab-table-head>
        </slab-table>`,
    );

    const isCanceled = await page
      .locator('slab-table-column-header [part~="resizer"]')
      .evaluate((element) => {
        const event = new Event('touchstart', {
          bubbles: true,
          cancelable: true,
        });

        element.dispatchEvent(event);

        return event.defaultPrevented;
      });

    expect(isCanceled).toBe(true);
  },
);

test(
  'names a resizable Column Header from its text, unless it is named already',
  { tag: '@miscellaneous' },
  async ({ render, page, setProperty }) => {
    await render(
      () =>
        html`<slab-table aria-label="Pours">
          <slab-table-head>
            <slab-table-row>
              <slab-table-column-header id="slab" resizable sortable>
                Slab
              </slab-table-column-header>
              <slab-table-column-header aria-label="Cubic yards" resizable>
                Yards
              </slab-table-column-header>
            </slab-table-row>
          </slab-table-head>
        </slab-table>`,
    );

    const slab = page.locator('#slab');
    const yards = page.getByRole('columnheader', { name: 'Cubic yards' });

    // Rather than from the resizer's value as well.
    await expect(slab).toHaveAttribute('aria-label', 'Slab');
    await expect(yards).toHaveAttribute('aria-label', 'Cubic yards');

    await expect(
      page.getByRole('slider', { name: 'Resize Yards' }),
    ).toBeVisible();

    await slab.evaluate((element) => {
      element.textContent = 'Pour';
    });

    await expect(slab).toHaveAttribute('aria-label', 'Pour');

    await expect(
      page.getByRole('slider', { name: 'Resize Pour' }),
    ).toBeVisible();

    await setProperty(slab, 'resizable', false);
    await expect(slab).not.toHaveAttribute('aria-label');
    await expect(page.getByRole('slider')).toHaveCount(1);

    // Named by you after it named itself.
    await setProperty(slab, 'resizable', true);
    await expect(slab).toHaveAttribute('aria-label', 'Pour');

    await slab.evaluate((element) => {
      element.setAttribute('aria-label', 'Pour name');
      element.textContent = 'Pour date';
    });

    await expect(
      page.getByRole('slider', { name: 'Resize Pour date' }),
    ).toBeVisible();

    await expect(slab).toHaveAttribute('aria-label', 'Pour name');

    await setProperty(slab, 'resizable', false);
    await expect(slab).toHaveAttribute('aria-label', 'Pour name');
  },
);

test(
  'words its resizer with `resizeLabel` and `widthLabel`',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-table aria-label="Pours">
          <slab-table-head>
            <slab-table-row>
              <slab-table-column-header
                resizable
                width="100"
                .resizeLabel=${(column: string) => `Largeur de ${column}`}
                .widthLabel=${(width: number) => `${width} px`}
              >
                Slab
              </slab-table-column-header>
            </slab-table-row>
          </slab-table-head>
        </slab-table>`,
    );

    await expect(
      page.getByRole('slider', { name: 'Largeur de Slab' }),
    ).toHaveAttribute('aria-valuetext', '100 px');
  },
);

test(
  'renders only the rows in view when virtual',
  { tag: '@miscellaneous' },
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

    const scroller = page.locator('[part="scroller"]');

    await expect(
      page.getByRole('cell', { name: 'Pour 0', exact: true }),
    ).toBeVisible();

    await expect(
      page.getByRole('cell', { name: 'Pour 999', exact: true }),
    ).toBeHidden();

    // Ten in view plus a few after, and the head row, rather than all
    // thousand.
    expect(await page.getByRole('row').count()).toBeLessThan(30);

    // As tall as it would be with every row rendered, so the scrollbar is too.
    expect(await scroller.evaluate(({ scrollHeight }) => scrollHeight)).toBe(
      20_020,
    );

    await scroller.evaluate((element) => {
      element.scrollTop = 10_000;
    });

    await expect(
      page.getByRole('cell', { name: 'Pour 500', exact: true }),
    ).toBeInViewport();

    await expect(
      page.getByRole('cell', { name: 'Pour 0', exact: true }),
    ).toBeHidden();

    // Where it would be with every row rendered: below the head row, which
    // takes the first 20 pixels.
    const [tableTop, rowTop] = await Promise.all([
      scroller.evaluate((element) => element.getBoundingClientRect().top),
      page
        .getByRole('row', { name: 'Pour 500', exact: true })
        .evaluate((element) => element.getBoundingClientRect().top),
    ]);

    expect(rowTop - tableTop).toBe(20 + 500 * 20 - 10_000);
  },
);

test(
  'lays out none of its rows when virtual until they are defined',
  { tag: '@miscellaneous' },
  async ({ page }) => {
    await page.goto(viteUrl);

    // In variables rather than written inline: TypeScript resolves a literal
    // specifier as a module, and these are paths the dev server serves rather
    // than ones TypeScript can resolve.
    const paths = ['/src/table.ts', '/src/table.cell.ts'];

    await page.evaluate(async (paths) => {
      await Promise.all(paths.map((path) => import(path)));

      document.body.innerHTML = `<style>
          slab-table {
            block-size: 200px;
          }

          acme-table-row {
            block-size: 20px;
          }
        </style>

        <slab-table aria-label="Pours" virtual>
          <slab-table-body>
            ${Array.from({ length: 1000 }, (_, index) => {
              return `<acme-table-row><slab-table-cell>Pour ${index}</slab-table-cell></acme-table-row>`;
            }).join('')}
          </slab-table-body>
        </slab-table>`;
    }, paths);

    // Every row, rather than the ones in view, would be laid out before the
    // rows' definition loads, and giving thousands of laid-out rows their
    // shadow roots takes seconds.
    await expect(page.locator('acme-table-row').first()).toBeHidden();

    const path = '/src/table.row.class.ts';

    await page.evaluate(async (path) => {
      interface Module {
        default: CustomElementConstructor;
      }

      const { default: TableRow } = (await import(path)) as Module;

      window.customElements.define('acme-table-row', class extends TableRow {});
    }, path);

    await expect(
      page.getByRole('cell', { name: 'Pour 0', exact: true }),
    ).toBeVisible();

    await expect(
      page.getByRole('cell', { name: 'Pour 999', exact: true }),
    ).toBeHidden();

    expect(await page.getByRole('row').count()).toBeLessThan(30);
  },
);

test(
  'lays out none of its rows when virtual until it is defined',
  { tag: '@miscellaneous' },
  async ({ page }) => {
    await page.goto(viteUrl);

    // In variables rather than written inline: TypeScript resolves a literal
    // specifier as a module, and these are paths the dev server serves rather
    // than ones TypeScript can resolve.
    const paths = [
      '/src/table.body.ts',
      '/src/table.cell.ts',
      '/src/table.row.ts',
    ];

    await page.evaluate(async (paths) => {
      await Promise.all(paths.map((path) => import(path)));

      document.body.innerHTML = `<style>
          slab-table {
            block-size: 200px;
          }

          slab-table-row {
            block-size: 20px;
          }
        </style>

        <slab-table aria-label="Pours" virtual>
          <slab-table-body>
            ${Array.from({ length: 1000 }, (_, index) => {
              return `<slab-table-row><slab-table-cell>Pour ${index}</slab-table-cell></slab-table-row>`;
            }).join('')}
          </slab-table-body>
        </slab-table>`;
    }, paths);

    // Its Body holds them, since it can't tell which are in view.
    await expect(page.locator('slab-table-row').first()).toBeHidden();

    const path = '/src/table.ts';

    await page.evaluate(async (path) => {
      await import(path);
    }, path);

    await expect(
      page.getByRole('cell', { name: 'Pour 0', exact: true }),
    ).toBeVisible();

    await expect(
      page.getByRole('cell', { name: 'Pour 999', exact: true }),
    ).toBeHidden();

    expect(await page.getByRole('row').count()).toBeLessThan(30);
  },
);

test(
  'renders the rows in view across its bodies when virtual',
  { tag: '@miscellaneous' },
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
            <slab-table-body>
              ${Array.from({ length: 100 }, (_, index) => {
                return html`<slab-table-row>
                  <slab-table-cell>First ${index}</slab-table-cell>
                </slab-table-row>`;
              })}
            </slab-table-body>
            <slab-table-body>
              ${Array.from({ length: 100 }, (_, index) => {
                return html`<slab-table-row>
                  <slab-table-cell>Second ${index}</slab-table-cell>
                </slab-table-row>`;
              })}
            </slab-table-body>
          </slab-table>`,
    );

    const scroller = page.locator('[part="scroller"]');

    expect(await scroller.evaluate(({ scrollHeight }) => scrollHeight)).toBe(
      4000,
    );

    await scroller.evaluate((element) => {
      element.scrollTop = 3000;
    });

    await expect(
      page.getByRole('cell', { name: 'Second 50', exact: true }),
    ).toBeInViewport();

    await expect(
      page.getByRole('cell', { name: 'First 99', exact: true }),
    ).toBeHidden();

    const [tableTop, rowTop] = await Promise.all([
      scroller.evaluate((element) => element.getBoundingClientRect().top),
      page
        .getByRole('row', { name: 'Second 50', exact: true })
        .evaluate((element) => element.getBoundingClientRect().top),
    ]);

    expect(rowTop - tableTop).toBe(150 * 20 - 3000);
  },
);

test(
  'renders every row when virtual is removed',
  { tag: '@miscellaneous' },
  async ({ render, page, setProperty }) => {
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
            <slab-table-body>
              ${Array.from({ length: 100 }, (_, index) => {
                return html`<slab-table-row>
                  <slab-table-cell>Pour ${index}</slab-table-cell>
                </slab-table-row>`;
              })}
            </slab-table-body>
          </slab-table>`,
    );

    const table = page.getByRole('table');

    await expect(
      page.getByRole('cell', { name: 'Pour 99', exact: true }),
    ).toBeHidden();

    await setProperty(page.locator('slab-table'), 'virtual', false);

    await expect(
      page.getByRole('cell', { name: 'Pour 99', exact: true }),
    ).toBeVisible();

    await expect(page.getByRole('row')).toHaveCount(100);
    await expect(table).not.toHaveAttribute('aria-rowcount');

    await expect(page.getByRole('row').first()).not.toHaveAttribute(
      'aria-rowindex',
    );

    // Laid out as a table again, rather than scrolling.
    expect(await table.evaluate(({ scrollHeight }) => scrollHeight)).toBe(2000);
  },
);

test(
  'renders nothing when it has no body rows and is virtual',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-table aria-label="Pours" virtual>
          <slab-table-head>
            <slab-table-row>
              <slab-table-column-header>Slab</slab-table-column-header>
            </slab-table-row>
          </slab-table-head>
        </slab-table>`,
    );

    await expect(page.getByRole('columnheader')).toBeVisible();
    await expect(page.getByRole('table')).toHaveAttribute('aria-rowcount', '1');
  },
);

test(
  'dispatches "loadmore" as its end nears the view',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<style>
            slab-table-row {
              block-size: 10rem;
            }
          </style>

          <slab-table aria-label="Pours">
            <slab-table-body>
              ${Array.from(
                { length: 20 },
                (_, index) =>
                  html`<slab-table-row>
                    <slab-table-cell>${index}</slab-table-cell>
                  </slab-table-row>`,
              )}
            </slab-table-body>
          </slab-table>`,
    );

    const host = page.locator('slab-table');

    await expect(host).not.toDispatchEvents(
      () => page.evaluate(() => window.scrollBy(0, 160)),
      [{ type: 'loadmore' }],
    );

    await expect(host).toDispatchEvents(
      () =>
        page.evaluate(() =>
          window.scrollTo(0, document.documentElement.scrollHeight),
        ),
      [{ bubbles: true, composed: true, type: 'loadmore' }],
    );
  },
);

test(
  'shows its loading slot below its rows while busy, and asks for more after',
  { tag: '@miscellaneous' },
  async ({ render, page, setProperty }) => {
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

    const host = page.locator('slab-table');
    const loading = page.getByText('Loading');

    await expect(loading).toBeVisible();
    await expect(host).toHaveAttribute('aria-busy', 'true');

    expect(
      await host.evaluate((element) => element.matches(':state(busy)')),
    ).toBe(true);

    // Below the rows.
    const rowBottom = await page
      .getByRole('row')
      .evaluate((element) => element.getBoundingClientRect().bottom);

    const loadingTop = await loading.evaluate(
      (element) => element.getBoundingClientRect().top,
    );

    expect(loadingTop).toBeGreaterThanOrEqual(rowBottom);

    await expect(host).toDispatchEvents(
      () => setProperty(host, 'busy', false),
      [{ type: 'loadmore' }],
    );

    await expect(loading).toBeHidden();
    await expect(host).not.toHaveAttribute('aria-busy');

    expect(
      await host.evaluate((element) => element.matches(':state(busy)')),
    ).toBe(false);
  },
);

test(
  'asks for more until nothing more is loaded',
  { tag: '@miscellaneous' },
  async ({ render, page, setProperty }) => {
    await render(
      () =>
        html`<slab-table aria-label="Pours" busy>
          <slab-table-body>
            <slab-table-row>
              <slab-table-cell>Driveway</slab-table-cell>
            </slab-table-row>
          </slab-table-body>
        </slab-table>`,
    );

    const host = page.locator('slab-table');

    // Loads one each of the first two times, neither of which fills the view,
    // and then nothing.
    await host.evaluate((element: Table) => {
      let count = 0;

      element.addEventListener('loadmore', async () => {
        count++;
        element.dataset.count = String(count);
        element.busy = true;

        await new Promise((resolve) => setTimeout(resolve, 10));

        if (count <= 2) {
          const cell = document.createElement('slab-table-cell');
          cell.textContent = String(count);

          const row = document.createElement('slab-table-row');
          row.append(cell);
          element.querySelector('slab-table-body')?.append(row);
        }

        element.busy = false;
      });
    });

    await setProperty(host, 'busy', false);
    await expect(host).toHaveAttribute('data-count', '3');

    await expect(host).not.toDispatchEvents(
      () => setProperty(host, 'multiple', true),
      [{ type: 'loadmore' }],
    );
  },
);

test(
  'leaves an aria-busy of your own until it is busy',
  { tag: '@miscellaneous' },
  async ({ render, page, setProperty }) => {
    await render(
      () =>
        html`<slab-table aria-label="Pours" aria-busy="true">
          <slab-table-body>
            <slab-table-row>
              <slab-table-cell>Driveway</slab-table-cell>
            </slab-table-row>
          </slab-table-body>
        </slab-table>`,
    );

    const host = page.locator('slab-table');

    await setProperty(host, 'multiple', true);
    await expect(host).toHaveAttribute('aria-busy', 'true');
  },
);

test(
  'dispatches "loadmore" as its end nears the view while virtual',
  { tag: '@miscellaneous' },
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
            <slab-table-body>
              ${Array.from({ length: 1000 }, (_, index) => {
                return html`<slab-table-row>
                  <slab-table-cell>Pour ${index}</slab-table-cell>
                </slab-table-row>`;
              })}
            </slab-table-body>
            <span slot="loading">Loading</span>
          </slab-table>`,
    );

    const host = page.locator('slab-table');
    const scroller = page.locator('[part="scroller"]');

    await expect(host).not.toDispatchEvents(
      () => scroller.evaluate((element) => element.scrollBy(0, 2000)),
      [{ type: 'loadmore' }],
    );

    await expect(host).toDispatchEvents(
      () =>
        scroller.evaluate((element) => {
          element.scrollTop = element.scrollHeight;
        }),
      [{ type: 'loadmore' }],
    );
  },
);

test(
  'hides the rows in a collapsed row, and shows them once it expands',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-table aria-label="Files">
          <slab-table-body>
            <slab-table-row>
              <slab-table-cell row-header>Documents</slab-table-cell>
            </slab-table-row>
            <slab-table-row level="2" id="photos">
              <slab-table-cell row-header>Photos</slab-table-cell>
            </slab-table-row>
            <slab-table-row level="3">
              <slab-table-cell row-header>Beach.jpg</slab-table-cell>
            </slab-table-row>
            <slab-table-row>
              <slab-table-cell row-header>Notes.txt</slab-table-cell>
            </slab-table-row>
          </slab-table-body>
        </slab-table>`,
    );

    const documents = page.locator('slab-table-row').first();
    const photos = page.locator('#photos');

    await expect(page.getByText('Photos')).toBeHidden();
    await expect(page.getByText('Beach.jpg')).toBeHidden();
    await expect(page.getByText('Notes.txt')).toBeVisible();

    await documents.evaluate((row: TableRow) => {
      row.expanded = true;
    });

    await expect(page.getByText('Photos')).toBeVisible();
    await expect(page.getByText('Beach.jpg')).toBeHidden();

    await photos.evaluate((row: TableRow) => {
      row.expanded = true;
    });

    await expect(page.getByText('Beach.jpg')).toBeVisible();

    // Collapsing a row hides every row in it, however deep.
    await documents.evaluate((row: TableRow) => {
      row.expanded = false;
    });

    await expect(page.getByText('Photos')).toBeHidden();
    await expect(page.getByText('Beach.jpg')).toBeHidden();
  },
);

test(
  'dispatches "toggle" as a row expands and collapses, though not as it is first rendered',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-table aria-label="Files">
          <slab-table-body>
            <slab-table-row expanded>
              <slab-table-cell row-header>Documents</slab-table-cell>
            </slab-table-row>
            <slab-table-row level="2">
              <slab-table-cell row-header>Taxes.pdf</slab-table-cell>
            </slab-table-row>
          </slab-table-body>
        </slab-table>`,
    );

    const row = page.locator('slab-table-row').first();

    await expect(page.locator('slab-table')).toDispatchEvents(
      () =>
        row.evaluate((row: TableRow) => {
          row.expanded = false;
        }),
      [{ type: 'toggle', bubbles: true, cancelable: false, composed: true }],
    );

    await expect(page.getByText('Taxes.pdf')).toBeHidden();

    const states = await row.evaluate(async (row: TableRow) => {
      const events: string[] = [];

      row.addEventListener('toggle', (event) => {
        const { newState, oldState } = event as ToggleEvent;
        events.push(`${oldState} ${newState}`);
      });

      row.expanded = true;
      await row.updateComplete;

      return events;
    });

    expect(states).toStrictEqual(['closed open']);
  },
);

test(
  'gives a row with children, or that is expandable, a toggle button in its row header or first Cell',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-table aria-label="Files" toggle-label="Show files">
          <slab-table-body>
            <slab-table-row>
              <slab-table-cell>2 folders</slab-table-cell>
              <slab-table-cell row-header>Documents</slab-table-cell>
            </slab-table-row>
            <slab-table-row level="2">
              <slab-table-cell>1 file</slab-table-cell>
              <slab-table-cell row-header>Taxes.pdf</slab-table-cell>
            </slab-table-row>
            <slab-table-row expandable>
              <slab-table-cell>Photos</slab-table-cell>
              <slab-table-cell>—</slab-table-cell>
            </slab-table-row>
          </slab-table-body>
        </slab-table>`,
    );

    await expect(page.locator('slab-table')).toMatchAriaSnapshot(`
      - table "Files":
        - rowgroup:
          - row "2 folders Show files Documents":
            - cell "2 folders"
            - rowheader "Show files Documents":
              - button "Show files"
              - text: Documents
          - row "Show files Photos —":
            - cell "Show files Photos":
              - button "Show files"
              - text: Photos
            - cell "—"
    `);

    // An expandable row's children are added once it expands.
    await page.getByRole('button', { name: 'Show files' }).last().click();

    await page.locator('slab-table-row[expandable]').evaluate((row) => {
      row.insertAdjacentHTML(
        'afterend',
        '<slab-table-row level="2"><slab-table-cell>Beach.jpg</slab-table-cell></slab-table-row>',
      );
    });

    await expect(page.getByText('Beach.jpg')).toBeVisible();

    await expect(
      page.locator('slab-table-row').last().locator('[part~="indent"]'),
    ).toHaveCount(1);

    await expect(
      page
        .locator('slab-table-row')
        .last()
        .locator('[part~="toggle-placeholder"]'),
    ).toHaveCount(1);
  },
);

test(
  "takes a row's level as at most one more than the row before it's, and starts over in each Body",
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-table aria-label="Files">
          <slab-table-body>
            <slab-table-row expanded id="documents">
              <slab-table-cell>Documents</slab-table-cell>
            </slab-table-row>
            <slab-table-row level="3" id="taxes">
              <slab-table-cell>Taxes.pdf</slab-table-cell>
            </slab-table-row>
          </slab-table-body>
          <slab-table-body>
            <slab-table-row level="2" id="notes">
              <slab-table-cell>Notes.txt</slab-table-cell>
            </slab-table-row>
          </slab-table-body>
        </slab-table>`,
    );

    // Taxes.pdf is one level in, and in Documents.
    await expect(
      page.locator('#taxes slab-table-cell [part~="indent"]'),
    ).toHaveCount(1);

    // Notes.txt is at the top of its own Body, with no row above it to be in.
    await expect(
      page.locator('#notes slab-table-cell [part~="indent"]'),
    ).toHaveCount(0);

    await page.locator('#documents').evaluate((row: TableRow) => {
      row.expanded = false;
    });

    await expect(page.getByText('Taxes.pdf')).toBeHidden();
    await expect(page.getByText('Notes.txt')).toBeVisible();
  },
);

test(
  'sets :state(parent), :state(expanded) and :state(busy) on rows, and on the toggle Cell, and aria-busy on a busy row',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-table aria-label="Files">
          <slab-table-body>
            <slab-table-row expanded>
              <slab-table-cell row-header>Documents</slab-table-cell>
              <slab-table-cell>—</slab-table-cell>
            </slab-table-row>
            <slab-table-row level="2">
              <slab-table-cell row-header>Taxes.pdf</slab-table-cell>
              <slab-table-cell>2 MB</slab-table-cell>
            </slab-table-row>
          </slab-table-body>
        </slab-table>`,
    );

    const parent = page.locator('slab-table-row').first();
    const cell = parent.locator('slab-table-cell').first();

    const states = () =>
      page.evaluate(() =>
        [...document.querySelectorAll('slab-table-row, slab-table-cell')].map(
          (element) =>
            ['parent', 'expanded', 'busy']
              .filter((state) => element.matches(`:state(${state})`))
              .join(' '),
        ),
      );

    // Each row, then its Cells.
    expect(await states()).toStrictEqual([
      'parent expanded',
      'expanded',
      '',
      '',
      '',
      '',
    ]);

    await parent.evaluate((row: TableRow) => {
      row.expanded = false;
      row.busy = true;
    });

    await expect(cell.locator('[part~="toggle"]')).toHaveAttribute(
      'aria-expanded',
      'false',
    );

    await expect(parent).toHaveAttribute('aria-busy', 'true');

    expect(await states()).toStrictEqual([
      'parent busy',
      'busy',
      '',
      '',
      '',
      '',
    ]);

    await parent.evaluate((row: TableRow) => {
      row.busy = false;
    });

    await expect(parent).not.toHaveAttribute('aria-busy');
    expect(await states()).toStrictEqual(['parent', '', '', '', '', '']);
  },
);

test(
  'goes back to flat rows once none nests',
  { tag: '@miscellaneous' },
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

    await expect(page.getByRole('button', { name: 'Expand' })).toBeVisible();

    await page
      .locator('slab-table-row')
      .last()
      .evaluate((row: TableRow) => {
        row.level = 1;
      });

    await expect(page.getByRole('button', { name: 'Expand' })).toHaveCount(0);
    await expect(page.locator('[part~="toggle-placeholder"]')).toHaveCount(0);
    await expect(page.getByText('Taxes.pdf')).toBeVisible();
  },
);

test(
  'shows a hidden row once it is moved to a Table whose rows do not nest',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-table aria-label="Files">
            <slab-table-body>
              <slab-table-row>
                <slab-table-cell>Documents</slab-table-cell>
              </slab-table-row>
              <slab-table-row level="2" id="taxes">
                <slab-table-cell>Taxes.pdf</slab-table-cell>
              </slab-table-row>
            </slab-table-body>
          </slab-table>

          <slab-table aria-label="Archive">
            <slab-table-body id="archive"></slab-table-body>
          </slab-table>`,
    );

    await expect(page.getByText('Taxes.pdf')).toBeHidden();

    await page.evaluate(() => {
      document
        .querySelector('#archive')
        ?.append(document.querySelector('#taxes') as TableRow);
    });

    await expect(page.getByText('Taxes.pdf')).toBeVisible();
  },
);

test(
  'keeps nested rows collapsed when it is moved',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-table aria-label="Files"
          ><slab-table-body>
            <slab-table-row
              ><slab-table-cell>Documents</slab-table-cell></slab-table-row
            >
            <slab-table-row level="2"
              ><slab-table-cell>Taxes.pdf</slab-table-cell></slab-table-row
            >
          </slab-table-body></slab-table
        >`,
    );

    const host = page.locator('slab-table');

    await expect(page.getByText('Taxes.pdf')).toBeHidden();

    await host.evaluate((element) => {
      const section = document.createElement('section');
      document.body.append(section);
      section.append(element);
    });

    await expect(page.getByRole('button', { name: 'Expand' })).toBeVisible();
    await expect(page.getByText('Taxes.pdf')).toBeHidden();
  },
);

test(
  'renders its rows in view when virtual and moved',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-table aria-label="Files" virtual style="block-size: 20rem"
          ><slab-table-body>
            <slab-table-row
              ><slab-table-cell>Notes.txt</slab-table-cell></slab-table-row
            >
          </slab-table-body></slab-table
        >`,
    );

    const host = page.locator('slab-table');

    await expect(page.getByText('Notes.txt')).toBeVisible();

    await host.evaluate((element) => {
      const section = document.createElement('section');
      document.body.append(section);
      section.append(element);
    });

    await expect(page.getByText('Notes.txt')).toBeVisible();
  },
);

test(
  'names a row by its Cell when the Cell is defined after the row',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await render(
      () => html`
        <slab-table label="Label" multiple reorderable selectable>
          <slab-table-body>
            <slab-table-row>
              <slab-table-cell row-header>Driveway</slab-table-cell>
            </slab-table-row>
          </slab-table-body>
        </slab-table>
      `,
    );

    // A Cell of a kind that isn't defined until its row is.
    await page.locator('slab-table-row').evaluate(async (row) => {
      const cell = document.createElement('late-table-cell');
      cell.textContent = 'Patio';

      const late = document.createElement('slab-table-row');
      late.append(cell);
      row.after(late);

      await new Promise((resolve) => {
        requestAnimationFrame(resolve);
      });

      const TableCell = customElements.get('slab-table-cell');

      if (TableCell) {
        customElements.define('late-table-cell', class extends TableCell {});
      }
    });

    await expect(
      page.getByRole('button', { name: 'Reorder Patio' }),
    ).toBeAttached();

    await expect(
      page.getByRole('checkbox', { name: 'Select Patio' }),
    ).toBeAttached();
  },
);

test(
  'counts only the rows that are shown in aria-rowindex and aria-rowcount while virtual',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-table aria-label="Files" virtual style="block-size: 20rem">
          <slab-table-body>
            <slab-table-row>
              <slab-table-cell>Documents</slab-table-cell>
            </slab-table-row>
            <slab-table-row level="2">
              <slab-table-cell>Taxes.pdf</slab-table-cell>
            </slab-table-row>
            <slab-table-row>
              <slab-table-cell>Notes.txt</slab-table-cell>
            </slab-table-row>
          </slab-table-body>
        </slab-table>`,
    );

    const table = page.locator('slab-table');
    const rows = page.locator('slab-table-row');

    await expect(table).toHaveAttribute('aria-rowcount', '2');
    await expect(rows.nth(1)).not.toHaveAttribute('aria-rowindex');
    await expect(rows.nth(2)).toHaveAttribute('aria-rowindex', '2');
    await expect(page.getByText('Taxes.pdf')).toBeHidden();

    await rows.first().evaluate((row: TableRow) => {
      row.expanded = true;
    });

    await expect(table).toHaveAttribute('aria-rowcount', '3');
    await expect(rows.nth(1)).toHaveAttribute('aria-rowindex', '2');
    await expect(page.getByText('Taxes.pdf')).toBeVisible();
  },
);

test(
  'keeps its select-all check box in step with rows selected programmatically',
  { tag: '@miscellaneous' },
  async ({ page, render, setProperty }) => {
    await render(
      () =>
        html`<slab-table label="Label" multiple>
          <slab-table-head>
            <slab-table-row>
              <slab-table-column-header>Name</slab-table-column-header>
            </slab-table-row>
          </slab-table-head>
          <slab-table-body>
            <slab-table-row data-test="one">
              <slab-table-cell>One</slab-table-cell>
            </slab-table-row>
            <slab-table-row data-test="two">
              <slab-table-cell>Two</slab-table-cell>
            </slab-table-row>
          </slab-table-body>
        </slab-table>`,
    );

    const selectAll = page.getByRole('checkbox').first();

    await setProperty(page.locator('[data-test="one"]'), 'selected', true);
    await expect(selectAll).toBeChecked({ indeterminate: true });

    await setProperty(page.locator('[data-test="two"]'), 'selected', true);
    await expect(selectAll).toBeChecked();

    await setProperty(page.locator('[data-test="one"]'), 'selected', false);
    await setProperty(page.locator('[data-test="two"]'), 'selected', false);
    await expect(selectAll).not.toBeChecked();
    await expect(selectAll).not.toBeChecked({ indeterminate: true });
  },
);

test(
  'selects one row at a time when rows are added as one is selected',
  { tag: '@miscellaneous' },
  async ({ page, render }) => {
    await render(
      () =>
        html`<slab-table label="Label" selectable>
          <slab-table-body>
            <slab-table-row data-test="one" selected>
              <slab-table-cell>One</slab-table-cell>
            </slab-table-row>
            <slab-table-row data-test="two">
              <slab-table-cell>Two</slab-table-cell>
            </slab-table-row>
          </slab-table-body>
        </slab-table>`,
    );

    // The click lands before the Table has updated for the added row.
    await page.locator('[data-test="two"]').evaluate((row) => {
      const added = document.createElement('slab-table-row');

      added.toggleAttribute('selected', true);
      added.dataset.test = 'three';
      row.after(added);
      row.shadowRoot?.querySelector('input')?.click();
    });

    await expect(page.locator('[data-test="one"]')).toHaveJSProperty(
      'selected',
      false,
    );

    await expect(page.locator('[data-test="two"]')).toHaveJSProperty(
      'selected',
      true,
    );

    await expect(page.locator('[data-test="three"]')).toHaveJSProperty(
      'selected',
      false,
    );
  },
);

test(
  'keeps only its last selected row when `multiple` is unset as rows are moved in',
  { tag: '@miscellaneous' },
  async ({ page, render }) => {
    await render(
      () => html`
        <slab-table data-test="to" label="to" multiple selectable>
          <slab-table-body>
            <slab-table-row data-test="one" selected>
              <slab-table-cell>one</slab-table-cell>
            </slab-table-row>
            <slab-table-row data-test="two" selected>
              <slab-table-cell>two</slab-table-cell>
            </slab-table-row>
          </slab-table-body>
        </slab-table>
        <slab-table data-test="from" label="from" multiple selectable>
          <slab-table-body>
            <slab-table-row data-test="three" selected>
              <slab-table-cell>three</slab-table-cell>
            </slab-table-row>
            <slab-table-row data-test="four" selected>
              <slab-table-cell>four</slab-table-cell>
            </slab-table-row>
          </slab-table-body>
        </slab-table>
      `,
    );

    await page.locator('[data-test="to"]').evaluate((element: Table) => {
      const rows = document.querySelectorAll(
        '[data-test="three"], [data-test="four"]',
      );

      element.querySelector('slab-table-body')?.append(...rows);
      element.multiple = false;
    });

    await expect(page.locator('[data-test="one"]')).toHaveJSProperty(
      'selected',
      false,
    );

    await expect(page.locator('[data-test="two"]')).toHaveJSProperty(
      'selected',
      false,
    );

    await expect(page.locator('[data-test="three"]')).toHaveJSProperty(
      'selected',
      false,
    );

    await expect(page.locator('[data-test="four"]')).toHaveJSProperty(
      'selected',
      true,
    );
  },
);
