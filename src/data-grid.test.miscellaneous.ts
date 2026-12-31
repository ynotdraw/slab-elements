import { html } from 'lit';
import { expect, test } from './playwright/test.js';
import { viteUrl } from './playwright/constants.js';
import type DataGrid from './data-grid.js';

test('defines itself', { tag: '@miscellaneous' }, async ({ render, page }) => {
  await render(
    () =>
      html`<slab-data-grid aria-label="Pours">
        <slab-table-body>
          <slab-table-row>
            <slab-table-cell>Driveway</slab-table-cell>
          </slab-table-row>
        </slab-table-body>
      </slab-data-grid>`,
  );

  await expect(page.locator('slab-data-grid')).toBeInTheCustomElementRegistry(
    'slab-data-grid',
  );
});

test(
  'has one cell in the Tab order, and takes the controls in cells out of it',
  { tag: '@miscellaneous' },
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
          </slab-table-body>
        </slab-data-grid>`,
    );

    await expect(
      page.getByRole('gridcell', { name: 'Driveway' }),
    ).toHaveAttribute('tabindex', '0');

    await expect(
      page.getByRole('gridcell', { name: 'Edit Remove' }),
    ).toHaveAttribute('tabindex', '-1');

    await expect(page.getByRole('button', { name: 'Edit' })).toHaveAttribute(
      'tabindex',
      '-1',
    );

    await expect(page.getByRole('link', { name: 'Remove' })).toHaveAttribute(
      'tabindex',
      '-1',
    );

    // A control added later is taken out too.
    await page
      .locator('slab-table-cell')
      .nth(1)
      .evaluate((cell) => {
        const button = document.createElement('button');

        button.textContent = 'Open';
        cell.append(button);
      });

    await expect(page.getByRole('button', { name: 'Open' })).toHaveAttribute(
      'tabindex',
      '-1',
    );
  },
);

test(
  'treats a Slab control as a control, once it is defined',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-data-grid aria-label="Pours">
          <slab-table-body>
            <slab-table-row>
              <slab-table-cell>Driveway</slab-table-cell>
              <slab-table-cell>
                <slab-checkbox label="Poured"></slab-checkbox>
              </slab-table-cell>
              <slab-table-cell>
                <slab-text-field label="Yards"></slab-text-field>
              </slab-table-cell>
            </slab-table-row>
          </slab-table-body>
        </slab-data-grid>`,
    );

    await expect(page.locator('slab-checkbox')).toHaveAttribute(
      'tabindex',
      '-1',
    );

    await page.keyboard.press('Tab');
    await page.keyboard.press('ArrowRight');

    // A cell's only control, when it doesn't edit text, takes focus.
    await expect(page.getByRole('checkbox', { name: 'Poured' })).toBeFocused();

    // One that edits text in its shadow root doesn't.
    await page.keyboard.press('ArrowRight');
    await expect(page.getByRole('gridcell').nth(2)).toBeFocused();

    await page.keyboard.press('Enter');
    await expect(page.getByRole('textbox', { name: 'Yards' })).toBeFocused();
  },
);

test(
  'passes over disabled and hidden controls',
  { tag: '@miscellaneous' },
  async ({ render, page, removeAttribute }) => {
    await render(
      () =>
        html`<slab-data-grid aria-label="Pours">
          <slab-table-body>
            <slab-table-row>
              <slab-table-cell>Driveway</slab-table-cell>
              <slab-table-cell>
                <button type="button">Edit</button>
                <button disabled type="button">Pour</button>
                <span hidden><button type="button">Remove</button></span>
              </slab-table-cell>
            </slab-table-row>
          </slab-table-body>
        </slab-data-grid>`,
    );

    await page.keyboard.press('Tab');
    await page.keyboard.press('ArrowRight');
    await expect(page.getByRole('button', { name: 'Edit' })).toBeFocused();

    await removeAttribute(
      page.getByRole('button', { name: 'Pour' }),
      'disabled',
    );

    await page.keyboard.press('ArrowLeft');
    await page.keyboard.press('ArrowRight');

    // Now that the cell has two, it takes focus itself.
    await expect(page.getByRole('gridcell').nth(1)).toBeFocused();
  },
);

test(
  'puts a Column Header’s sort button in the Tab order when it becomes sortable',
  { tag: '@miscellaneous' },
  async ({ render, page, setAttribute }) => {
    await render(
      () =>
        html`<slab-data-grid aria-label="Pours">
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
        </slab-data-grid>`,
    );

    await setAttribute(
      page.locator('slab-table-column-header'),
      'sortable',
      '',
    );

    await page.keyboard.press('Tab');
    await expect(page.getByRole('button', { name: 'Slab' })).toBeFocused();
  },
);

test(
  'focuses its Tab stop on `focus()`',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-data-grid aria-label="Pours">
          <slab-table-body>
            <slab-table-row>
              <slab-table-cell>Driveway</slab-table-cell>
              <slab-table-cell>12</slab-table-cell>
            </slab-table-row>
          </slab-table-body>
        </slab-data-grid>`,
    );

    await page.locator('slab-data-grid').evaluate((grid: DataGrid) => {
      grid.focus();
    });

    await expect(
      page.getByRole('gridcell', { name: 'Driveway' }),
    ).toBeFocused();

    await page.keyboard.press('ArrowRight');

    await page.locator('body').evaluate((body) => {
      (document.activeElement as HTMLElement | null)?.blur();
      body.focus();
    });

    await page.locator('slab-data-grid').evaluate((grid: DataGrid) => {
      grid.focus();
    });

    await expect(page.getByRole('gridcell', { name: '12' })).toBeFocused();
  },
);

test(
  'moves its Tab stop to the first cell when the row with it is removed',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-data-grid aria-label="Pours">
          <slab-table-body>
            <slab-table-row>
              <slab-table-cell>Driveway</slab-table-cell>
            </slab-table-row>
            <slab-table-row id="patio">
              <slab-table-cell>Patio</slab-table-cell>
            </slab-table-row>
          </slab-table-body>
        </slab-data-grid>`,
    );

    await page.keyboard.press('Tab');
    await page.keyboard.press('ArrowDown');

    await page.locator('#patio').evaluate((row) => {
      row.remove();
    });

    await expect(
      page.getByRole('gridcell', { name: 'Driveway' }),
    ).toHaveAttribute('tabindex', '0');
  },
);

test(
  'moves the Tab stop to a cell’s control when the cell stops being a stop',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-data-grid aria-label="Pours">
          <slab-table-body>
            <slab-table-row>
              <slab-table-cell>Driveway</slab-table-cell>
              <slab-table-cell>
                <button type="button">Edit</button>
                <button type="button">Remove</button>
              </slab-table-cell>
            </slab-table-row>
          </slab-table-body>
        </slab-data-grid>`,
    );

    await page.keyboard.press('Tab');
    await page.keyboard.press('ArrowRight');

    // Now the cell's only control, and so its stop.
    await page.getByRole('button', { name: 'Remove' }).evaluate((button) => {
      button.remove();
    });

    await expect(page.getByRole('button', { name: 'Edit' })).toHaveAttribute(
      'tabindex',
      '0',
    );
  },
);

test(
  'takes controls out of the Tab order once they are defined',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-data-grid aria-label="Pours">
          <slab-table-body>
            <slab-table-row>
              <slab-table-cell>Driveway</slab-table-cell>
              <slab-table-cell>
                <acme-control></acme-control>
                <acme-control></acme-control>
              </slab-table-cell>
            </slab-table-row>
          </slab-table-body>
        </slab-data-grid>`,
    );

    await page.evaluate(() => {
      window.customElements.define(
        'acme-control',
        class extends HTMLElement {
          constructor() {
            super();

            this.attachShadow({
              delegatesFocus: true,
              mode: 'open',
            }).innerHTML = '<button type="button">Control</button>';
          }
        },
      );
    });

    await expect(page.locator('acme-control').first()).toHaveAttribute(
      'tabindex',
      '-1',
    );

    await expect(page.locator('acme-control').last()).toHaveAttribute(
      'tabindex',
      '-1',
    );
  },
);

test(
  'takes controls out of the Tab order once they are defined in a scoped registry',
  { tag: '@miscellaneous' },
  async ({ page }) => {
    await page.goto(viteUrl);

    const isSupported = await page.evaluate(() => {
      try {
        new CustomElementRegistry();
        return true;
      } catch {
        return false;
      }
    });

    test.skip(
      !isSupported,
      'Scoped custom element registries are unsupported.',
    );

    await page.evaluate(async () => {
      // In variables rather than written inline: TypeScript resolves a literal
      // specifier as a module, and these are paths the dev server serves
      // rather than ones TypeScript can resolve.
      const paths = [
        '/src/data-grid.class.ts',
        '/src/table.body.class.ts',
        '/src/table.row.class.ts',
        '/src/table.cell.class.ts',
      ];

      interface Module {
        default: typeof HTMLElement;
      }

      const [DataGrid, Body, Row, Cell] = await Promise.all(
        paths.map(async (path) => ((await import(path)) as Module).default),
      );

      const registry = new CustomElementRegistry();

      registry.define('acme-data-grid', DataGrid as typeof HTMLElement);
      registry.define('acme-table-body', Body as typeof HTMLElement);
      registry.define('acme-table-row', Row as typeof HTMLElement);
      registry.define('acme-table-cell', Cell as typeof HTMLElement);

      const host = document.createElement('div');

      document.body.append(host);

      host.attachShadow({
        customElementRegistry: registry,
        mode: 'open',
      }).innerHTML =
        `<acme-data-grid aria-label='Pours'><acme-table-body><acme-table-row><acme-table-cell><acme-control></acme-control><acme-control></acme-control></acme-table-cell></acme-table-row></acme-table-body></acme-data-grid>`;

      // A tick, so the Data Grid has looked for its controls before they're
      // defined.
      await new Promise((resolve) => setTimeout(resolve, 0));

      registry.define(
        'acme-control',
        class extends HTMLElement {
          constructor() {
            super();

            this.attachShadow({
              delegatesFocus: true,
              mode: 'open',
            }).innerHTML = '<button type="button">Control</button>';
          }
        },
      );
    });

    await expect(page.locator('acme-control').first()).toHaveAttribute(
      'tabindex',
      '-1',
    );

    await expect(page.locator('acme-control').last()).toHaveAttribute(
      'tabindex',
      '-1',
    );
  },
);

test(
  'can be extended and registered under another tag name',
  { tag: '@miscellaneous' },
  async ({ page }) => {
    await page.goto(viteUrl);

    await page.evaluate(async () => {
      // In variables rather than written inline: TypeScript resolves a literal
      // specifier as a module, and these are paths the dev server serves
      // rather than ones TypeScript can resolve.
      const path = '/src/data-grid.ts';

      interface Module {
        default: CustomElementConstructor;
      }

      const { default: DataGrid } = (await import(path)) as Module;

      window.customElements.define('acme-data-grid', class extends DataGrid {});

      document.body.innerHTML = `<acme-data-grid aria-label='Pours'><slab-table-body><slab-table-row><slab-table-cell>Driveway</slab-table-cell><slab-table-cell>Patio</slab-table-cell></slab-table-row></slab-table-body></acme-data-grid>`;
    });

    await expect(page.locator('acme-data-grid')).toBeInTheCustomElementRegistry(
      'acme-data-grid',
    );

    await page.keyboard.press('Tab');
    await page.keyboard.press('ArrowRight');
    await expect(page.getByRole('gridcell', { name: 'Patio' })).toBeFocused();
  },
);

test(
  'stops watching its cells once it is removed, and ignores keys outside them',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-data-grid aria-label="Pours">
          <slab-table-body>
            <slab-table-row>
              <slab-table-cell>Driveway</slab-table-cell>
            </slab-table-row>
          </slab-table-body>
        </slab-data-grid>`,
    );

    const grid = page.locator('slab-data-grid');

    const isDefaultPrevented = await grid.evaluate((element) => {
      const event = new KeyboardEvent('keydown', {
        bubbles: true,
        cancelable: true,
        key: 'ArrowDown',
      });

      element.dispatchEvent(event);

      return event.defaultPrevented;
    });

    expect(isDefaultPrevented).toBe(false);

    const isConnected = await grid.evaluate(async (element: DataGrid) => {
      const parent = element.parentElement;

      element.remove();
      parent?.append(element);
      await element.updateComplete;

      return element.isConnected;
    });

    expect(isConnected).toBe(true);
  },
);

test(
  'has grid cells, where a Table has cells',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-data-grid aria-label="Outer" selectable>
          <slab-table-body>
            <slab-table-row>
              <slab-table-cell>
                <slab-table aria-label="Inner" selectable>
                  <slab-table-body>
                    <slab-table-row>
                      <slab-table-cell>Driveway</slab-table-cell>
                    </slab-table-row>
                  </slab-table-body>
                </slab-table>
              </slab-table-cell>
            </slab-table-row>
          </slab-table-body>
          <slab-table-foot>
            <slab-table-row>
              <slab-table-cell>Total</slab-table-cell>
            </slab-table-row>
          </slab-table-foot>
        </slab-data-grid>`,
    );

    await expect(page.locator('slab-data-grid')).toHaveAttribute(
      'role',
      'grid',
    );

    await expect(page.locator('slab-table')).toHaveAttribute('role', 'table');

    await expect(page.locator('slab-table slab-table-cell')).toHaveAttribute(
      'role',
      'cell',
    );

    await expect(
      page.locator('slab-data-grid > slab-table-foot slab-table-cell'),
    ).toHaveAttribute('role', 'gridcell');

    await expect(page.getByRole('gridcell')).toHaveCount(4);
  },
);

test(
  'moves focus from a row’s toggle button to its row header',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-data-grid aria-label="Files">
          <slab-table-body>
            <slab-table-row>
              <slab-table-cell row-header>
                Documents <a href="#documents">Open</a>
              </slab-table-cell>
            </slab-table-row>
            <slab-table-row level="2">
              <slab-table-cell row-header>Taxes.pdf</slab-table-cell>
            </slab-table-row>
          </slab-table-body>
        </slab-data-grid>`,
    );

    // Safari doesn't focus a clicked button, so it's focused from here.
    await page
      .locator('[part~="toggle"]')
      .evaluate((toggle: HTMLElement) => toggle.focus());

    const cell = page.getByRole('rowheader', { name: 'Documents' });

    await expect(cell).toBeFocused();

    // The cell is a stop of its own, though its only other control is a
    // link, and Enter goes to the link rather than the toggle button.
    await page.keyboard.press('ArrowRight');

    await expect(page.locator('slab-table-row').first()).toHaveAttribute(
      'aria-expanded',
      'true',
    );

    await page.keyboard.press('Enter');
    await expect(page.getByRole('link', { name: 'Open' })).toBeFocused();
  },
);

test(
  'keeps only its last selected row when `multiple` is unset as rows are moved in',
  { tag: '@miscellaneous' },
  async ({ page, render }) => {
    await render(
      () => html`
        <slab-data-grid data-test="to" label="to" multiple selectable>
          <slab-table-body>
            <slab-table-row data-test="one" selected>
              <slab-table-cell>one</slab-table-cell>
            </slab-table-row>
            <slab-table-row data-test="two" selected>
              <slab-table-cell>two</slab-table-cell>
            </slab-table-row>
          </slab-table-body>
        </slab-data-grid>
        <slab-data-grid data-test="from" label="from" multiple selectable>
          <slab-table-body>
            <slab-table-row data-test="three" selected>
              <slab-table-cell>three</slab-table-cell>
            </slab-table-row>
            <slab-table-row data-test="four" selected>
              <slab-table-cell>four</slab-table-cell>
            </slab-table-row>
          </slab-table-body>
        </slab-data-grid>
      `,
    );

    await page.locator('[data-test="to"]').evaluate((element: DataGrid) => {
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
