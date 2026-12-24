import { html } from 'lit';
import { expect, test } from './playwright/test.js';

test(
  'sorts a column on Enter and Space, skipping headers that are not sortable on Tab',
  { tag: '@keyboard' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-table aria-label="Pours">
          <slab-table-head>
            <slab-table-row>
              <slab-table-column-header>Slab</slab-table-column-header>
              <slab-table-column-header sortable
                >Yards</slab-table-column-header
              >
              <slab-table-column-header sortable>Mix</slab-table-column-header>
            </slab-table-row>
          </slab-table-head>
          <slab-table-body>
            <slab-table-row>
              <slab-table-cell>Driveway</slab-table-cell>
              <slab-table-cell>12</slab-table-cell>
              <slab-table-cell>4,000 psi</slab-table-cell>
            </slab-table-row>
          </slab-table-body>
        </slab-table>`,
    );

    const table = page.locator('slab-table');

    await page.keyboard.press('Tab');
    await expect(page.getByRole('button', { name: 'Yards' })).toBeFocused();

    await expect(table).toDispatchEvents(
      () => page.keyboard.press('Enter'),
      [{ type: 'sort' }],
    );

    await expect(
      page.getByRole('columnheader', { name: 'Yards' }),
    ).toHaveAttribute('aria-sort', 'ascending');

    await page.keyboard.press('Tab');
    await expect(page.getByRole('button', { name: 'Mix' })).toBeFocused();

    await expect(table).toDispatchEvents(
      () => page.keyboard.press(' '),
      [{ type: 'sort' }],
    );

    await expect(
      page.getByRole('columnheader', { name: 'Mix' }),
    ).toHaveAttribute('aria-sort', 'ascending');

    await expect(
      page.getByRole('columnheader', { name: 'Yards' }),
    ).not.toHaveAttribute('aria-sort');
  },
);

test(
  'selects a row on Space on its check box, after the head row’s on Tab',
  { tag: '@keyboard' },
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

    await page.keyboard.press('Tab');

    await expect(
      page.getByRole('checkbox', { name: 'Select all' }),
    ).toBeFocused();

    await page.keyboard.press('Tab');

    await expect(
      page.getByRole('checkbox', { name: 'Select Driveway' }),
    ).toBeFocused();

    await expect(table).toDispatchEvents(
      () => page.keyboard.press(' '),
      [{ type: 'change' }],
    );

    await expect(page.locator('#driveway')).toHaveJSProperty('selected', true);
    await expect(page.locator('#patio')).toHaveJSProperty('selected', false);

    await page.keyboard.press('Tab');
    await page.keyboard.press(' ');

    await expect(page.locator('#patio')).toHaveJSProperty('selected', true);
  },
);

test(
  'resizes a column with the arrow keys, Home and End',
  { tag: '@keyboard' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-table aria-label="Pours">
          <slab-table-head>
            <slab-table-row>
              <slab-table-column-header
                id="slab"
                max-width="200"
                min-width="60"
                resizable
                width="100"
              >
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

    const table = page.locator('slab-table');
    const header = page.locator('#slab');
    const resizer = page.getByRole('slider', { name: 'Resize Slab' });

    await page.keyboard.press('Tab');
    await expect(resizer).toBeFocused();

    await expect(table).toDispatchEvents(
      () => page.keyboard.press('ArrowRight'),
      [
        {
          type: 'resize',
          bubbles: true,
          cancelable: false,
          composed: true,
          target: 'slab',
        },
        {
          type: 'resizeend',
          bubbles: true,
          cancelable: false,
          composed: true,
          target: 'slab',
        },
      ],
    );

    await expect(header).toHaveJSProperty('width', 110);
    await expect(resizer).toHaveAttribute('aria-valuetext', '110 pixels');

    await page.keyboard.press('ArrowLeft');
    await page.keyboard.press('ArrowLeft');
    await expect(header).toHaveJSProperty('width', 90);

    await page.keyboard.press('ArrowUp');
    await expect(header).toHaveJSProperty('width', 100);

    await page.keyboard.press('ArrowDown');
    await expect(header).toHaveJSProperty('width', 90);

    await page.keyboard.press('End');
    await expect(header).toHaveJSProperty('width', 200);

    await expect(table).not.toDispatchEvents(
      () => page.keyboard.press('ArrowRight'),
      [{ type: 'resize' }],
    );

    await page.keyboard.press('Home');
    await expect(header).toHaveJSProperty('width', 60);

    await expect(table).not.toDispatchEvents(async () => {
      await page.keyboard.press('PageUp');
      await page.keyboard.press('PageDown');
      await page.keyboard.press('a');
    }, [{ type: 'resize' }]);

    await expect(header).toHaveJSProperty('width', 60);
  },
);

test(
  'swaps Left and Right on a resizer when it is right to left',
  { tag: '@keyboard' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-table aria-label="Pours" dir="rtl">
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

    await page.getByRole('slider', { name: 'Resize Slab' }).focus();
    await page.keyboard.press('ArrowLeft');
    await expect(header).toHaveJSProperty('width', 110);

    await page.keyboard.press('ArrowRight');
    await page.keyboard.press('ArrowRight');
    await expect(header).toHaveJSProperty('width', 90);
  },
);

test(
  'leaves End alone on a resizer without `max-width`',
  { tag: '@keyboard' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-table aria-label="Pours">
          <slab-table-head>
            <slab-table-row>
              <slab-table-column-header resizable width="100">
                Slab
              </slab-table-column-header>
            </slab-table-row>
          </slab-table-head>
        </slab-table>`,
    );

    await page.getByRole('slider', { name: 'Resize Slab' }).focus();

    await expect(page.locator('slab-table')).not.toDispatchEvents(
      () => page.keyboard.press('End'),
      [{ type: 'resize' }],
    );

    await expect(
      page.getByRole('columnheader', { name: 'Slab' }),
    ).toHaveJSProperty('width', 100);
  },
);

const getOrder = (page: import('@playwright/test').Page) => {
  return page.locator('slab-table-body').evaluate((body) => {
    return [...body.children]
      .map((row) => row.textContent.trim().replaceAll(/\s+/g, ' '))
      .join(', ');
  });
};

test(
  'moves the body row focus is in via Control or Command with Shift and Up or Down when `reorderable`',
  { tag: '@keyboard' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-table aria-label="Pours" reorderable selectable>
          <slab-table-head>
            <slab-table-row>
              <slab-table-column-header sortable>Name</slab-table-column-header>
            </slab-table-row>
          </slab-table-head>
          <slab-table-body>
            <slab-table-row>
              <slab-table-cell>Driveway</slab-table-cell>
            </slab-table-row>
            <slab-table-row>
              <slab-table-cell>Patio</slab-table-cell>
            </slab-table-row>
            <slab-table-row>
              <slab-table-cell>
                Steps
                <input aria-label="Note" />
              </slab-table-cell>
            </slab-table-row>
          </slab-table-body>
        </slab-table>`,
    );

    const handle = page.getByRole('button', { name: 'Reorder Driveway' });
    const row = page.getByRole('row', { name: /Driveway/ });

    await handle.focus();

    await expect(row).toDispatchEvents(
      () => page.keyboard.press('ControlOrMeta+Shift+ArrowDown'),
      [{ type: 'move', bubbles: true, cancelable: false, composed: true }],
    );

    expect(await getOrder(page)).toBe('Patio, Driveway, Steps');
    await expect(handle).toBeFocused();

    // From the row's check box too.
    await page.getByRole('checkbox', { name: 'Select Driveway' }).focus();
    await page.keyboard.press('ControlOrMeta+Shift+ArrowUp');
    expect(await getOrder(page)).toBe('Driveway, Patio, Steps');

    // Not past the start, not from a control that edits text, and not from
    // the head row.
    await handle.focus();
    await page.keyboard.press('ControlOrMeta+Shift+ArrowUp');

    await page.getByRole('textbox', { name: 'Note' }).focus();
    await page.keyboard.press('ControlOrMeta+Shift+ArrowUp');

    await page.getByRole('button', { name: 'Name' }).focus();
    await page.keyboard.press('ControlOrMeta+Shift+ArrowDown');

    expect(await getOrder(page)).toBe('Driveway, Patio, Steps');
  },
);

test(
  'moves a nested body row with the rows in it, among the rows beside it, via Control or Command with Shift and Up or Down when `reorderable`',
  { tag: '@keyboard' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-table aria-label="Files" reorderable>
          <slab-table-body>
            <slab-table-row>
              <slab-table-cell row-header>Alpha</slab-table-cell>
            </slab-table-row>
            <slab-table-row>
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

    // Past a collapsed row and the rows in it, rather than in among them.
    await page.getByRole('button', { name: 'Reorder Alpha' }).focus();
    await page.keyboard.press('ControlOrMeta+Shift+ArrowDown');

    expect(await getOrder(page)).toBe('Docs, Readme, Guide, Alpha, Zeta');
    await expect(page.getByText('Readme')).toBeHidden();

    // With the rows in it, either way.
    await page.getByRole('button', { name: 'Reorder Docs' }).focus();
    await page.keyboard.press('ControlOrMeta+Shift+ArrowDown');

    expect(await getOrder(page)).toBe('Alpha, Docs, Readme, Guide, Zeta');

    await page.keyboard.press('ControlOrMeta+Shift+ArrowUp');

    expect(await getOrder(page)).toBe('Docs, Readme, Guide, Alpha, Zeta');

    await page.keyboard.press('ControlOrMeta+Shift+ArrowDown');

    expect(await getOrder(page)).toBe('Alpha, Docs, Readme, Guide, Zeta');

    // Among the rows in the same row, and not out of it.
    await page.getByRole('button', { name: 'Expand' }).click();
    await page.getByRole('button', { name: 'Reorder Readme' }).focus();
    await page.keyboard.press('ControlOrMeta+Shift+ArrowDown');

    expect(await getOrder(page)).toBe('Alpha, Docs, Guide, Readme, Zeta');

    await page.keyboard.press('ControlOrMeta+Shift+ArrowDown');

    expect(await getOrder(page)).toBe('Alpha, Docs, Guide, Readme, Zeta');

    await expect(
      page.getByRole('button', { name: 'Reorder Readme' }),
    ).toBeFocused();
  },
);

test(
  'expands and collapses a row on Enter and Space on its toggle button',
  { tag: '@keyboard' },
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

    const button = page.getByRole('button', { name: 'Expand' });

    await page.keyboard.press('Tab');
    await expect(button).toBeFocused();

    await page.keyboard.press('Enter');
    await expect(button).toHaveAttribute('aria-expanded', 'true');
    await expect(page.getByText('Taxes.pdf')).toBeVisible();

    await page.keyboard.press(' ');
    await expect(button).toHaveAttribute('aria-expanded', 'false');
    await expect(page.getByText('Taxes.pdf')).toBeHidden();
  },
);
