import { html } from 'lit';
import { expect, test } from './playwright/test.js';

test(
  'moves between cells with the arrow keys, Home and End, and leaves on Tab',
  { tag: '@keyboard' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-data-grid aria-label="Pours">
            <slab-table-foot>
              <slab-table-row>
                <slab-table-cell row-header>Total</slab-table-cell>
                <slab-table-cell>20</slab-table-cell>
                <slab-table-cell>—</slab-table-cell>
              </slab-table-row>
            </slab-table-foot>
            <slab-table-head>
              <slab-table-row>
                <slab-table-column-header>Slab</slab-table-column-header>
                <slab-table-column-header>Yards</slab-table-column-header>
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
              </slab-table-row>
            </slab-table-body>
          </slab-data-grid>

          <button type="button">After</button>`,
    );

    await page.keyboard.press('Tab');

    await expect(
      page.getByRole('columnheader', { name: 'Slab' }),
    ).toBeFocused();

    await page.keyboard.press('ArrowLeft');

    await expect(
      page.getByRole('columnheader', { name: 'Slab' }),
    ).toBeFocused();

    await page.keyboard.press('ArrowUp');

    await expect(
      page.getByRole('columnheader', { name: 'Slab' }),
    ).toBeFocused();

    await page.keyboard.press('ArrowRight');

    await expect(
      page.getByRole('columnheader', { name: 'Yards' }),
    ).toBeFocused();

    await page.keyboard.press('ArrowDown');
    await expect(page.getByRole('gridcell', { name: '12' })).toBeFocused();

    await page.keyboard.press('End');

    await expect(
      page.getByRole('gridcell', { name: '4,000 psi' }),
    ).toBeFocused();

    await page.keyboard.press('ArrowRight');

    await expect(
      page.getByRole('gridcell', { name: '4,000 psi' }),
    ).toBeFocused();

    // Patio's row is a cell shorter, so Down goes to its last.
    await page.keyboard.press('ArrowDown');
    await expect(page.getByRole('gridcell', { name: '8' })).toBeFocused();

    // The Foot's row is shown last, wherever it is in the markup.
    await page.keyboard.press('ArrowDown');
    await expect(page.getByRole('gridcell', { name: '20' })).toBeFocused();

    await page.keyboard.press('ArrowDown');
    await expect(page.getByRole('gridcell', { name: '20' })).toBeFocused();

    await page.keyboard.press('Home');
    await expect(page.getByRole('rowheader', { name: 'Total' })).toBeFocused();

    await page.keyboard.press('ControlOrMeta+Home');

    await expect(
      page.getByRole('columnheader', { name: 'Slab' }),
    ).toBeFocused();

    await page.keyboard.press('ControlOrMeta+End');
    await expect(page.getByRole('gridcell', { name: '—' })).toBeFocused();

    await page.keyboard.press('Tab');
    await expect(page.getByRole('button', { name: 'After' })).toBeFocused();

    // Back to the cell focus was last in.
    await page.keyboard.press('Shift+Tab');
    await expect(page.getByRole('gridcell', { name: '—' })).toBeFocused();
  },
);

test(
  'moves by as many rows as fit in the window on Page Down and Page Up',
  { tag: '@keyboard' },
  async ({ render, page }) => {
    await page.setViewportSize({ height: 200, width: 600 });

    await render(
      () =>
        html`<style>
            slab-table-row {
              block-size: 50px;
            }
          </style>

          <slab-data-grid aria-label="Numbers">
            <slab-table-body>
              <slab-table-row
                ><slab-table-cell>0</slab-table-cell></slab-table-row
              >
              <slab-table-row
                ><slab-table-cell>1</slab-table-cell></slab-table-row
              >
              <slab-table-row
                ><slab-table-cell>2</slab-table-cell></slab-table-row
              >
              <slab-table-row
                ><slab-table-cell>3</slab-table-cell></slab-table-row
              >
              <slab-table-row
                ><slab-table-cell>4</slab-table-cell></slab-table-row
              >
              <slab-table-row
                ><slab-table-cell>5</slab-table-cell></slab-table-row
              >
              <slab-table-row
                ><slab-table-cell>6</slab-table-cell></slab-table-row
              >
              <slab-table-row
                ><slab-table-cell>7</slab-table-cell></slab-table-row
              >
              <slab-table-row
                ><slab-table-cell>8</slab-table-cell></slab-table-row
              >
              <slab-table-row
                ><slab-table-cell>9</slab-table-cell></slab-table-row
              >
            </slab-table-body>
          </slab-data-grid>`,
    );

    await page.keyboard.press('Tab');
    await expect(page.getByRole('gridcell', { name: '0' })).toBeFocused();

    await page.keyboard.press('PageDown');
    await expect(page.getByRole('gridcell', { name: '4' })).toBeFocused();

    await page.keyboard.press('PageDown');
    await expect(page.getByRole('gridcell', { name: '8' })).toBeFocused();

    await page.keyboard.press('PageDown');
    await expect(page.getByRole('gridcell', { name: '9' })).toBeFocused();

    await page.keyboard.press('PageUp');
    await expect(page.getByRole('gridcell', { name: '5' })).toBeFocused();

    await page.keyboard.press('PageUp');
    await page.keyboard.press('PageUp');
    await expect(page.getByRole('gridcell', { name: '0' })).toBeFocused();
  },
);

test(
  'focuses the only control in a cell rather than the cell, such as a check box or a sort button',
  { tag: '@keyboard' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-data-grid aria-label="Pours" multiple>
          <slab-table-head>
            <slab-table-row>
              <slab-table-column-header sortable>Slab</slab-table-column-header>
              <slab-table-column-header>Yards</slab-table-column-header>
            </slab-table-row>
          </slab-table-head>
          <slab-table-body>
            <slab-table-row id="driveway">
              <slab-table-cell row-header>Driveway</slab-table-cell>
              <slab-table-cell>12</slab-table-cell>
            </slab-table-row>
          </slab-table-body>
        </slab-data-grid>`,
    );

    const grid = page.locator('slab-data-grid');

    await page.keyboard.press('Tab');

    await expect(
      page.getByRole('checkbox', { name: 'Select all' }),
    ).toBeFocused();

    await page.keyboard.press('ArrowRight');
    await expect(page.getByRole('button', { name: 'Slab' })).toBeFocused();

    await expect(grid).toDispatchEvents(
      () => page.keyboard.press('Enter'),
      [{ type: 'sort' }],
    );

    await page.keyboard.press('ArrowDown');

    await expect(
      page.getByRole('rowheader', { name: 'Driveway' }),
    ).toBeFocused();

    await page.keyboard.press('ArrowLeft');

    await expect(
      page.getByRole('checkbox', { name: 'Select Driveway' }),
    ).toBeFocused();

    await expect(grid).toDispatchEvents(
      () => page.keyboard.press(' '),
      [{ type: 'change' }],
    );

    await expect(page.locator('#driveway')).toHaveJSProperty('selected', true);
  },
);

test(
  'moves into a cell’s controls on Enter and F2, between them on Left and Right, and back on Escape and F2',
  { tag: '@keyboard' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-data-grid aria-label="Pours">
          <slab-table-body>
            <slab-table-row>
              <slab-table-cell>Driveway</slab-table-cell>
              <slab-table-cell>
                <button type="button">Edit</button>
                <a href="#remove">Remove</a>
              </slab-table-cell>
            </slab-table-row>
            <slab-table-row>
              <slab-table-cell>Patio</slab-table-cell>
              <slab-table-cell>8</slab-table-cell>
            </slab-table-row>
          </slab-table-body>
        </slab-data-grid>`,
    );

    const cell = page.getByRole('gridcell', { name: 'Edit Remove' });

    await page.keyboard.press('Tab');
    await page.keyboard.press('ArrowRight');
    await expect(cell).toBeFocused();

    await page.keyboard.press('Enter');
    await expect(page.getByRole('button', { name: 'Edit' })).toBeFocused();

    await page.keyboard.press('ArrowRight');
    await expect(page.getByRole('link', { name: 'Remove' })).toBeFocused();

    await page.keyboard.press('ArrowRight');
    await expect(page.getByRole('link', { name: 'Remove' })).toBeFocused();

    await page.keyboard.press('ArrowLeft');
    await expect(page.getByRole('button', { name: 'Edit' })).toBeFocused();

    await page.keyboard.press('ArrowLeft');
    await expect(cell).toBeFocused();

    await page.keyboard.press('F2');
    await expect(page.getByRole('button', { name: 'Edit' })).toBeFocused();

    await page.keyboard.press('F2');
    await expect(cell).toBeFocused();

    await page.keyboard.press('Enter');
    await page.keyboard.press('Escape');
    await expect(cell).toBeFocused();

    // Up and Down leave a control for the cell above or below.
    await page.keyboard.press('Enter');
    await page.keyboard.press('ArrowDown');
    await expect(page.getByRole('gridcell', { name: '8' })).toBeFocused();

    // Enter does nothing on a cell without controls.
    await page.keyboard.press('Enter');
    await expect(page.getByRole('gridcell', { name: '8' })).toBeFocused();
  },
);

test(
  'leaves a control that edits text its arrow keys, Home and End',
  { tag: '@keyboard' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-data-grid aria-label="Pours">
          <slab-table-body>
            <slab-table-row>
              <slab-table-cell>Driveway</slab-table-cell>
              <slab-table-cell>
                <input aria-label="Yards" value="12" />
              </slab-table-cell>
              <slab-table-cell>4,000 psi</slab-table-cell>
            </slab-table-row>
          </slab-table-body>
        </slab-data-grid>`,
    );

    const input = page.getByRole('textbox', { name: 'Yards' });

    await page.keyboard.press('Tab');
    await page.keyboard.press('ArrowRight');

    // A cell whose only control edits text takes focus itself.
    await expect(page.getByRole('gridcell').nth(1)).toBeFocused();

    await page.keyboard.press('Enter');
    await expect(input).toBeFocused();

    await page.keyboard.press('End');
    await page.keyboard.press('ArrowLeft');
    await page.keyboard.press('ArrowRight');
    await page.keyboard.type('5');
    await expect(input).toBeFocused();
    await expect(input).toHaveValue('125');

    await page.keyboard.press('Escape');
    await expect(page.getByRole('gridcell').nth(1)).toBeFocused();
  },
);

test(
  'selects a row on Shift+Space and every row on Control+A or Command+A',
  { tag: '@keyboard' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-data-grid aria-label="Pours" multiple>
          <slab-table-body>
            <slab-table-row id="driveway">
              <slab-table-cell row-header>Driveway</slab-table-cell>
            </slab-table-row>
            <slab-table-row id="patio">
              <slab-table-cell row-header>Patio</slab-table-cell>
            </slab-table-row>
            <slab-table-row disabled id="garage">
              <slab-table-cell row-header>Garage</slab-table-cell>
            </slab-table-row>
          </slab-table-body>
        </slab-data-grid>`,
    );

    const grid = page.locator('slab-data-grid');

    await page.keyboard.press('Tab');
    await page.keyboard.press('ArrowRight');

    await expect(
      page.getByRole('rowheader', { name: 'Driveway' }),
    ).toBeFocused();

    await expect(grid).toDispatchEvents(
      () => page.keyboard.press('Shift+Space'),
      [{ type: 'change' }],
    );

    await expect(page.locator('#driveway')).toHaveJSProperty('selected', true);

    await page.keyboard.press('Shift+Space');
    await expect(page.locator('#driveway')).toHaveJSProperty('selected', false);

    await expect(grid).toDispatchEvents(
      () => page.keyboard.press('ControlOrMeta+a'),
      [{ type: 'change' }],
    );

    await expect(page.locator('#driveway')).toHaveJSProperty('selected', true);
    await expect(page.locator('#patio')).toHaveJSProperty('selected', true);
    await expect(page.locator('#garage')).toHaveJSProperty('selected', false);

    await page.keyboard.press('ControlOrMeta+a');
    await expect(page.locator('#driveway')).toHaveJSProperty('selected', false);

    // A disabled row can't be selected.
    await page.keyboard.press('ArrowDown');
    await page.keyboard.press('ArrowDown');

    await expect(grid).not.toDispatchEvents(
      () => page.keyboard.press('Shift+Space'),
      [{ type: 'change' }],
    );

    await expect(page.locator('#garage')).toHaveJSProperty('selected', false);
  },
);

test(
  'selects only on Shift+Space when it is not `multiple`',
  { tag: '@keyboard' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-data-grid aria-label="Pours" selectable>
          <slab-table-body>
            <slab-table-row id="driveway">
              <slab-table-cell row-header>Driveway</slab-table-cell>
            </slab-table-row>
            <slab-table-row id="patio">
              <slab-table-cell row-header>Patio</slab-table-cell>
            </slab-table-row>
          </slab-table-body>
        </slab-data-grid>`,
    );

    await page.keyboard.press('Tab');
    await page.keyboard.press('ArrowRight');
    await page.keyboard.press('ControlOrMeta+a');

    await expect(page.locator('#driveway')).toHaveJSProperty('selected', false);

    await page.keyboard.press('Shift+Space');
    await page.keyboard.press('ArrowDown');
    await page.keyboard.press('Shift+Space');

    await expect(page.locator('#driveway')).toHaveJSProperty('selected', false);

    await expect(page.locator('#patio')).toHaveJSProperty('selected', true);
  },
);

test(
  'does not select on Shift+Space when it is not selectable',
  { tag: '@keyboard' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-data-grid aria-label="Pours">
          <slab-table-body>
            <slab-table-row id="driveway">
              <slab-table-cell row-header>Driveway</slab-table-cell>
            </slab-table-row>
          </slab-table-body>
        </slab-data-grid>`,
    );

    await page.keyboard.press('Tab');
    await page.keyboard.press('Shift+Space');

    await expect(page.locator('#driveway')).toHaveJSProperty('selected', false);
  },
);

test(
  'swaps Left and Right when it is right to left',
  { tag: '@keyboard' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-data-grid aria-label="Pours" dir="rtl">
          <slab-table-body>
            <slab-table-row>
              <slab-table-cell>One</slab-table-cell>
              <slab-table-cell>
                <button type="button">Two</button>
                <button type="button">Three</button>
              </slab-table-cell>
            </slab-table-row>
          </slab-table-body>
        </slab-data-grid>`,
    );

    await page.keyboard.press('Tab');
    await page.keyboard.press('ArrowLeft');

    await expect(
      page.getByRole('gridcell', { name: 'Two Three' }),
    ).toBeFocused();

    await page.keyboard.press('Enter');
    await page.keyboard.press('ArrowLeft');
    await expect(page.getByRole('button', { name: 'Three' })).toBeFocused();

    await page.keyboard.press('ArrowRight');
    await expect(page.getByRole('button', { name: 'Two' })).toBeFocused();

    await page.keyboard.press('Escape');
    await page.keyboard.press('ArrowRight');
    await expect(page.getByRole('gridcell', { name: 'One' })).toBeFocused();
  },
);

test(
  'leaves keys with Alt, Shift or Control alone, and keys a control handles itself',
  { tag: '@keyboard' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-data-grid aria-label="Pours">
          <slab-table-body>
            <slab-table-row>
              <slab-table-cell>One</slab-table-cell>
              <slab-table-cell>Two</slab-table-cell>
            </slab-table-row>
            <slab-table-row>
              <slab-table-cell>
                <button
                  type="button"
                  @keydown=${(event: KeyboardEvent) => {
                    event.preventDefault();
                  }}
                >
                  Three
                </button>
              </slab-table-cell>
            </slab-table-row>
          </slab-table-body>
        </slab-data-grid>`,
    );

    const one = page.getByRole('gridcell', { name: 'One' });

    await page.keyboard.press('Tab');
    await page.keyboard.press('Alt+ArrowRight');
    await expect(one).toBeFocused();

    await page.keyboard.press('Shift+ArrowRight');
    await expect(one).toBeFocused();

    await page.keyboard.press('ControlOrMeta+ArrowDown');
    await expect(one).toBeFocused();

    await page.keyboard.press('a');
    await expect(one).toBeFocused();

    await page.keyboard.press('ArrowDown');
    await expect(page.getByRole('button', { name: 'Three' })).toBeFocused();

    await page.keyboard.press('ArrowUp');
    await expect(page.getByRole('button', { name: 'Three' })).toBeFocused();
  },
);

test(
  'passes over rows without cells',
  { tag: '@keyboard' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-data-grid aria-label="Pours">
          <slab-table-body>
            <slab-table-row>
              <slab-table-cell>One</slab-table-cell>
            </slab-table-row>
            <slab-table-row></slab-table-row>
            <slab-table-row>
              <slab-table-cell>Two</slab-table-cell>
            </slab-table-row>
          </slab-table-body>
        </slab-data-grid>`,
    );

    await page.keyboard.press('Tab');
    await page.keyboard.press('ArrowDown');
    await expect(page.getByRole('gridcell', { name: 'Two' })).toBeFocused();
  },
);

test(
  'moves through the controls of a Table in a cell as the cell’s',
  { tag: '@keyboard' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-data-grid aria-label="Outer">
          <slab-table-body>
            <slab-table-row>
              <slab-table-cell>One</slab-table-cell>
              <slab-table-cell>
                <slab-table aria-label="Inner">
                  <slab-table-body>
                    <slab-table-row>
                      <slab-table-cell>
                        <button type="button">Two</button>
                      </slab-table-cell>
                      <slab-table-cell>
                        <button type="button">Three</button>
                      </slab-table-cell>
                    </slab-table-row>
                  </slab-table-body>
                </slab-table>
              </slab-table-cell>
            </slab-table-row>
          </slab-table-body>
        </slab-data-grid>`,
    );

    await page.keyboard.press('Tab');
    await page.keyboard.press('ArrowRight');
    await page.keyboard.press('Enter');
    await expect(page.getByRole('button', { name: 'Two' })).toBeFocused();

    await page.keyboard.press('ArrowRight');
    await expect(page.getByRole('button', { name: 'Three' })).toBeFocused();

    await page.keyboard.press('Escape');
    await expect(page.getByRole('gridcell').nth(1)).toBeFocused();
  },
);

test(
  'resizes a column from its Column Header, with Enter into the resizer and Escape out',
  { tag: '@keyboard' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<button type="button">Before</button>

          <slab-data-grid aria-label="Pours">
            <slab-table-head>
              <slab-table-row>
                <slab-table-column-header resizable width="100">
                  Slab
                </slab-table-column-header>
                <slab-table-column-header resizable sortable width="100">
                  Yards
                </slab-table-column-header>
              </slab-table-row>
            </slab-table-head>
            <slab-table-body>
              <slab-table-row>
                <slab-table-cell>Driveway</slab-table-cell>
                <slab-table-cell>12</slab-table-cell>
              </slab-table-row>
            </slab-table-body>
          </slab-data-grid>`,
    );

    const slab = page.getByRole('columnheader', { name: 'Slab' });
    const yards = page.getByRole('columnheader', { name: 'Yards' });

    // The resizer is a control, so the Column Header is the stop.
    await page.keyboard.press('Tab');
    await page.keyboard.press('Tab');
    await expect(slab).toBeFocused();

    await page.keyboard.press('Enter');

    await expect(
      page.getByRole('slider', { name: 'Resize Slab' }),
    ).toBeFocused();

    // The resizer keeps the arrow keys.
    await page.keyboard.press('ArrowRight');
    await page.keyboard.press('ArrowDown');
    await page.keyboard.press('ArrowRight');
    await expect(slab).toHaveJSProperty('width', 110);

    await expect(
      page.getByRole('slider', { name: 'Resize Slab' }),
    ).toBeFocused();

    await page.keyboard.press('Escape');
    await expect(slab).toBeFocused();

    // A sortable one goes to its button first, and Right to the resizer.
    await page.keyboard.press('ArrowRight');
    await expect(yards).toBeFocused();

    await page.keyboard.press('Enter');
    await expect(page.getByRole('button', { name: 'Yards' })).toBeFocused();

    await page.keyboard.press('ArrowRight');

    await expect(
      page.getByRole('slider', { name: 'Resize Yards' }),
    ).toBeFocused();

    await page.keyboard.press('ArrowLeft');
    await expect(yards).toHaveJSProperty('width', 90);

    await page.keyboard.press('Escape');
    await expect(yards).toBeFocused();

    // Tab leaves the Data Grid rather than stopping at the resizers.
    await page.keyboard.press('Shift+Tab');
    await expect(page.getByRole('button', { name: 'Before' })).toBeFocused();
  },
);

test(
  'moves to rows that are not rendered when virtual',
  { tag: '@keyboard' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<style>
            slab-data-grid {
              block-size: 200px;
            }

            slab-table-row {
              block-size: 20px;
            }
          </style>

          <slab-data-grid aria-label="Pours" virtual>
            <slab-table-head>
              <slab-table-row>
                <slab-table-column-header>Slab</slab-table-column-header>
                <slab-table-column-header>Yards</slab-table-column-header>
              </slab-table-row>
            </slab-table-head>
            <slab-table-body>
              ${Array.from({ length: 1000 }, (_, index) => {
                return html`<slab-table-row>
                  <slab-table-cell>Pour ${index}</slab-table-cell>
                  <slab-table-cell>${index} yards</slab-table-cell>
                </slab-table-row>`;
              })}
            </slab-table-body>
          </slab-data-grid>`,
    );

    await page.keyboard.press('Tab');
    await page.keyboard.press('ControlOrMeta+End');

    const last = page.getByRole('gridcell', { name: '999 yards' });

    await expect(last).toBeFocused();
    await expect(last).toBeInViewport();

    await expect(
      page.getByRole('gridcell', { name: 'Pour 0', exact: true }),
    ).toBeHidden();

    await page.keyboard.press('ControlOrMeta+Home');

    await expect(
      page.getByRole('columnheader', { name: 'Slab' }),
    ).toBeFocused();

    await expect(last).toBeHidden();

    for (let index = 0; index < 30; index++) {
      await page.keyboard.press('ArrowDown');
    }

    const cell = page.getByRole('gridcell', { name: 'Pour 29', exact: true });

    await expect(cell).toBeFocused();
    await expect(cell).toBeInViewport();
  },
);

test(
  'keeps its Tab stop when its row is scrolled away from and virtual',
  { tag: '@keyboard' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<style>
            slab-data-grid {
              block-size: 200px;
            }

            slab-table-row {
              block-size: 20px;
            }
          </style>

          <button type="button">Before</button>

          <slab-data-grid aria-label="Pours" virtual>
            <slab-table-body>
              ${Array.from({ length: 1000 }, (_, index) => {
                return html`<slab-table-row>
                  <slab-table-cell>Pour ${index}</slab-table-cell>
                </slab-table-row>`;
              })}
            </slab-table-body>
          </slab-data-grid>

          <button type="button">After</button>`,
    );

    const scroller = page.locator('[part="scroller"]');
    const cell = page.getByRole('gridcell', { name: 'Pour 1', exact: true });

    await page.keyboard.press('Tab');
    await page.keyboard.press('Tab');
    await page.keyboard.press('ArrowDown');
    await expect(cell).toBeFocused();

    await page.keyboard.press('Tab');
    await expect(page.getByRole('button', { name: 'After' })).toBeFocused();

    await scroller.evaluate((element) => {
      element.scrollTop = 10_000;
    });

    await expect(
      page.getByRole('gridcell', { name: 'Pour 500', exact: true }),
    ).toBeInViewport();

    await page.keyboard.press('Shift+Tab');
    await expect(cell).toBeFocused();

    // And leaves for what's before it, rather than stopping at what scrolls.
    await page.keyboard.press('Shift+Tab');
    await expect(page.getByRole('button', { name: 'Before' })).toBeFocused();
  },
);

test(
  'takes the controls of rows rendered as it scrolls out of the Tab order when virtual',
  { tag: '@keyboard' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<style>
            slab-data-grid {
              block-size: 200px;
            }

            slab-table-row {
              block-size: 30px;
            }
          </style>

          <slab-data-grid aria-label="Pours" virtual>
            <slab-table-body>
              ${Array.from({ length: 1000 }, (_, index) => {
                return html`<slab-table-row>
                  <slab-table-cell>Pour ${index}</slab-table-cell>
                  <slab-table-cell>
                    <button type="button">Edit ${index}</button>
                  </slab-table-cell>
                </slab-table-row>`;
              })}
            </slab-table-body>
          </slab-data-grid>

          <button type="button">After</button>`,
    );

    await page.locator('[part="scroller"]').evaluate((element) => {
      element.scrollTop = 15_000;
    });

    const button = page.getByRole('button', { name: 'Edit 500', exact: true });

    await expect(button).toBeInViewport();
    await expect(button).toHaveAttribute('tabindex', '-1');

    // So Tab goes from the grid's one stop to what's after it.
    await page.keyboard.press('Tab');
    await page.keyboard.press('Tab');

    await expect(page.getByRole('button', { name: 'After' })).toBeFocused();
  },
);

test(
  'moves focus to a row handle as a cell, and moves the row focus is in via Control or Command with Shift and Up or Down when `reorderable`',
  { tag: '@keyboard' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-data-grid aria-label="Pours" reorderable>
          <slab-table-head>
            <slab-table-row>
              <slab-table-column-header>Name</slab-table-column-header>
            </slab-table-row>
          </slab-table-head>
          <slab-table-body>
            <slab-table-row>
              <slab-table-cell>Driveway</slab-table-cell>
            </slab-table-row>
            <slab-table-row>
              <slab-table-cell>Patio</slab-table-cell>
            </slab-table-row>
          </slab-table-body>
        </slab-data-grid>`,
    );

    const getOrder = () =>
      page.locator('slab-table-body').evaluate((body) => {
        return [...body.children]
          .map((row) => row.textContent.trim())
          .join(', ');
      });

    await page.keyboard.press('Tab');
    await page.keyboard.press('ArrowDown');

    await expect(
      page.getByRole('button', { name: 'Reorder Driveway' }),
    ).toBeFocused();

    await page.keyboard.press('ArrowRight');

    const cell = page.getByRole('gridcell', { name: 'Driveway', exact: true });
    await expect(cell).toBeFocused();

    await expect(page.getByRole('row', { name: /Driveway/ })).toDispatchEvents(
      () => page.keyboard.press('ControlOrMeta+Shift+ArrowDown'),
      [{ type: 'move', bubbles: true, cancelable: false, composed: true }],
    );

    expect(await getOrder()).toBe('Patio, Driveway');
    await expect(cell).toBeFocused();

    // The arrow keys still move between cells.
    await page.keyboard.press('ArrowUp');

    await expect(
      page.getByRole('gridcell', { name: 'Patio', exact: true }),
    ).toBeFocused();
  },
);

test(
  'moves a nested row with the rows in it, past a collapsed row rather than into it, via Control or Command with Shift and Up or Down when `reorderable`',
  { tag: '@keyboard' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-data-grid aria-label="Files" reorderable>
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
            <slab-table-row>
              <slab-table-cell row-header>Zeta</slab-table-cell>
            </slab-table-row>
          </slab-table-body>
        </slab-data-grid>`,
    );

    const getOrder = () =>
      page.locator('slab-table-body').evaluate((body) => {
        return [...body.children]
          .map((row) => row.textContent.trim())
          .join(', ');
      });

    await page.keyboard.press('Tab');

    await expect(
      page.getByRole('button', { name: 'Reorder Alpha' }),
    ).toBeFocused();

    await page.keyboard.press('ControlOrMeta+Shift+ArrowDown');

    expect(await getOrder()).toBe('Docs, Readme, Alpha, Zeta');

    await expect(page.getByRole('row', { name: /Docs/ })).toHaveAttribute(
      'aria-expanded',
      'false',
    );

    await expect(page.getByRole('row', { name: /Readme/ })).toBeHidden();

    await page.getByRole('button', { name: 'Reorder Docs' }).focus();
    await page.keyboard.press('ControlOrMeta+Shift+ArrowDown');

    expect(await getOrder()).toBe('Alpha, Docs, Readme, Zeta');
  },
);

test(
  'expands a row on Right and collapses it on Left from its row header, and moves to its parent row on Left',
  { tag: '@keyboard' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-data-grid aria-label="Files">
          <slab-table-body>
            <slab-table-row>
              <slab-table-cell row-header>Documents</slab-table-cell>
              <slab-table-cell>—</slab-table-cell>
            </slab-table-row>
            <slab-table-row level="2">
              <slab-table-cell row-header>Taxes.pdf</slab-table-cell>
              <slab-table-cell>2 MB</slab-table-cell>
            </slab-table-row>
            <slab-table-row>
              <slab-table-cell row-header>Notes.txt</slab-table-cell>
              <slab-table-cell>1 KB</slab-table-cell>
            </slab-table-row>
          </slab-table-body>
        </slab-data-grid>`,
    );

    const documents = page.getByRole('rowheader', { name: 'Documents' });
    const row = page.locator('slab-table-row').first();

    await page.keyboard.press('Tab');
    await expect(documents).toBeFocused();

    // A collapsed row's children are passed over.
    await page.keyboard.press('ArrowDown');

    await expect(
      page.getByRole('rowheader', { name: 'Notes.txt' }),
    ).toBeFocused();

    await page.keyboard.press('ArrowUp');

    await expect(row).toDispatchEvents(
      () => page.keyboard.press('ArrowRight'),
      [{ type: 'toggle', bubbles: true, cancelable: false, composed: true }],
    );

    await expect(row).toHaveAttribute('aria-expanded', 'true');
    await expect(documents).toBeFocused();

    // Right on an expanded row moves to the next cell.
    await page.keyboard.press('ArrowRight');
    await expect(page.getByRole('gridcell', { name: '—' })).toBeFocused();

    await page.keyboard.press('ArrowLeft');
    await page.keyboard.press('ArrowDown');

    const taxes = page.getByRole('rowheader', { name: 'Taxes.pdf' });

    await expect(taxes).toBeFocused();

    // Right on a row without children moves to the next cell too.
    await page.keyboard.press('ArrowRight');
    await expect(page.getByRole('gridcell', { name: '2 MB' })).toBeFocused();

    // Left from a cell that isn't the row header moves to the previous cell.
    await page.keyboard.press('ArrowLeft');
    await expect(taxes).toBeFocused();

    await page.keyboard.press('ArrowLeft');
    await expect(documents).toBeFocused();

    await page.keyboard.press('ArrowLeft');
    await expect(row).toHaveAttribute('aria-expanded', 'false');
    await expect(documents).toBeFocused();

    // A row at the top level has no parent to move to.
    await page.keyboard.press('ArrowLeft');
    await expect(documents).toBeFocused();
  },
);

test(
  'expands and collapses a row from its first Cell, with Left and Right swapped in a right-to-left Data Grid',
  { tag: '@keyboard' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-data-grid aria-label="Files" dir="rtl">
          <slab-table-body>
            <slab-table-row>
              <slab-table-cell>Documents</slab-table-cell>
            </slab-table-row>
            <slab-table-row level="2">
              <slab-table-cell>Taxes.pdf</slab-table-cell>
            </slab-table-row>
          </slab-table-body>
        </slab-data-grid>`,
    );

    const row = page.locator('slab-table-row').first();

    await page.keyboard.press('Tab');
    await page.keyboard.press('ArrowLeft');
    await expect(row).toHaveAttribute('aria-expanded', 'true');

    await page.keyboard.press('ArrowRight');
    await expect(row).toHaveAttribute('aria-expanded', 'false');
  },
);

test(
  'moves from a selectable row header to its check box on Left, rather than to its parent row',
  { tag: '@keyboard' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-data-grid aria-label="Files" selectable>
          <slab-table-body>
            <slab-table-row expanded>
              <slab-table-cell row-header>Documents</slab-table-cell>
            </slab-table-row>
            <slab-table-row level="2">
              <slab-table-cell row-header>Taxes.pdf</slab-table-cell>
            </slab-table-row>
          </slab-table-body>
        </slab-data-grid>`,
    );

    await page.getByRole('rowheader', { name: 'Taxes.pdf' }).click();
    await page.keyboard.press('ArrowLeft');

    await expect(
      page.getByRole('checkbox', { name: 'Select Taxes.pdf' }),
    ).toBeFocused();
  },
);

test(
  'puts the Tab stop on the row a collapsed row is in, when it was in the collapsed row',
  { tag: '@keyboard' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-data-grid aria-label="Files">
            <slab-table-body>
              <slab-table-row expanded>
                <slab-table-cell row-header>Documents</slab-table-cell>
              </slab-table-row>
              <slab-table-row level="2" expanded>
                <slab-table-cell row-header>Photos</slab-table-cell>
              </slab-table-row>
              <slab-table-row level="3">
                <slab-table-cell row-header>Beach.jpg</slab-table-cell>
              </slab-table-row>
            </slab-table-body>
          </slab-data-grid>

          <button type="button">After</button>`,
    );

    await page.getByRole('rowheader', { name: 'Beach.jpg' }).click();
    await page.getByRole('button', { name: 'After' }).focus();

    await page
      .locator('slab-table-row')
      .first()
      .evaluate((row) => {
        (row as HTMLElement & { expanded: boolean }).expanded = false;
      });

    await page.keyboard.press('Shift+Tab');

    await expect(
      page.getByRole('rowheader', { name: 'Documents' }),
    ).toBeFocused();
  },
);

test(
  'reaches a control that moves its own focus from its cell, and leaves it its arrow keys',
  { tag: '@keyboard' },
  async ({ render, page }) => {
    await render(
      () => html`
        <slab-data-grid label="Label">
          <slab-table-body>
            <slab-table-row>
              <slab-table-cell>
                <slab-select label="Select">
                  <slab-option label="A" value="a"></slab-option>
                </slab-select>
              </slab-table-cell>
              <slab-table-cell>Two</slab-table-cell>
            </slab-table-row>
          </slab-table-body>
        </slab-data-grid>
        <button>After</button>
      `,
    );

    await page.keyboard.press('Tab');
    await expect(page.getByRole('gridcell').first()).toBeFocused();

    await page.keyboard.press('Enter');
    await expect(page.getByRole('combobox')).toBeFocused();

    await page.keyboard.press('ArrowDown');
    await expect(page.locator('slab-select')).toHaveJSProperty('open', true);

    // Closes the Select, then leaves it.
    await page.keyboard.press('Escape');
    await expect(page.locator('slab-select')).toHaveJSProperty('open', false);
    await page.keyboard.press('Escape');
    await expect(page.getByRole('gridcell').first()).toBeFocused();

    await page.keyboard.press('Enter');
    await page.keyboard.press('Tab');
    await expect(page.getByRole('button')).toBeFocused();

    // Back to the control, once.
    await page.keyboard.press('Shift+Tab');
    await expect(page.getByRole('combobox')).toBeFocused();
  },
);

// Safari's VoiceOver doesn't announce a row selected from one of its cells. A
// stand-in for `ariaNotify()` too, since not every browser has one, and a real
// one can't be listened to.
test(
  'announces a row selected or not on Shift+Space in WebKit',
  { tag: '@keyboard' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-data-grid aria-label="Pours" selectable>
          <slab-table-body>
            <slab-table-row>
              <slab-table-cell row-header>Driveway</slab-table-cell>
            </slab-table-row>
          </slab-table-body>
        </slab-data-grid>`,
    );

    await page.evaluate(() => {
      const announcements: string[] = [];

      Object.assign(globalThis, { announcements });

      Object.defineProperty(navigator, 'userAgent', {
        configurable: true,
        value:
          'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.0 Safari/605.1.15',
      });

      Object.defineProperty(Document.prototype, 'ariaNotify', {
        configurable: true,
        value(message: string) {
          announcements.push(message);
        },
      });
    });

    const announcements = () =>
      page.evaluate(
        () =>
          (globalThis as unknown as { announcements: string[] }).announcements,
      );

    await page.keyboard.press('Tab');
    await page.keyboard.press('ArrowRight');
    await page.keyboard.press('Shift+Space');
    await page.keyboard.press('Shift+Space');

    expect(await announcements()).toStrictEqual([
      'Driveway, selected',
      'Driveway',
    ]);
  },
);

test(
  'does not announce a row selected on Shift+Space outside WebKit',
  { tag: '@keyboard' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-data-grid aria-label="Pours" selectable>
          <slab-table-body>
            <slab-table-row>
              <slab-table-cell row-header>Driveway</slab-table-cell>
            </slab-table-row>
          </slab-table-body>
        </slab-data-grid>`,
    );

    await page.evaluate(() => {
      const announcements: string[] = [];

      Object.assign(globalThis, { announcements });

      Object.defineProperty(navigator, 'userAgent', {
        configurable: true,
        value:
          'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/142.0.0.0 Safari/537.36',
      });

      Object.defineProperty(Document.prototype, 'ariaNotify', {
        configurable: true,
        value(message: string) {
          announcements.push(message);
        },
      });
    });

    const announcements = () =>
      page.evaluate(
        () =>
          (globalThis as unknown as { announcements: string[] }).announcements,
      );

    await page.keyboard.press('Tab');
    await page.keyboard.press('ArrowRight');
    await page.keyboard.press('Shift+Space');

    await expect(page.locator('slab-table-row')).toHaveJSProperty(
      'selected',
      true,
    );

    expect(await announcements()).toStrictEqual([]);
  },
);
