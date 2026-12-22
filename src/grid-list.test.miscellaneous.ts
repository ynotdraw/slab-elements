import { html } from 'lit';
import { expect, test } from './playwright/test.js';
import { viteUrl } from './playwright/constants.js';
import type GridList from './grid-list.js';

test('defines itself', { tag: '@miscellaneous' }, async ({ render, page }) => {
  await render(
    () =>
      html`<slab-grid-list label="Label">
        <slab-grid-list-item>One</slab-grid-list-item>
      </slab-grid-list>`,
  );

  await expect(page.locator('slab-grid-list')).toBeInTheCustomElementRegistry(
    'slab-grid-list',
  );
});

test(
  'has its rows in `items` and its selected ones in `selectedItems`',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-grid-list label="Label" multiple>
          <slab-grid-list-item>One</slab-grid-list-item>
          <slab-grid-list-item selected>Two</slab-grid-list-item>
          <slab-grid-list-item selected>Three</slab-grid-list-item>
        </slab-grid-list>`,
    );

    const host = page.locator('slab-grid-list');

    const [items, selected] = await host.evaluate<
      [string[], string[]],
      void,
      GridList
    >((element) => [
      element.items.map(({ text }) => text),
      element.selectedItems.map(({ text }) => text),
    ]);

    expect(items).toStrictEqual(['One', 'Two', 'Three']);
    expect(selected).toStrictEqual(['Two', 'Three']);

    await expect(host).toHaveJSProperty(
      'selectedItem',
      await page.locator('slab-grid-list-item').nth(1).elementHandle(),
    );
  },
);

test(
  'selects one row at a time when they are selected programmatically, unless `multiple`',
  { tag: '@miscellaneous' },
  async ({ render, page, setProperty }) => {
    await render(
      () =>
        html`<slab-grid-list label="Label" selectable>
          <slab-grid-list-item selected>One</slab-grid-list-item>
          <slab-grid-list-item>Two</slab-grid-list-item>
          <slab-grid-list-item>Three</slab-grid-list-item>
        </slab-grid-list>`,
    );

    const host = page.locator('slab-grid-list');
    const items = page.locator('slab-grid-list-item');

    await expect(host).not.toDispatchEvents(
      () => setProperty(items.nth(1), 'selected', true),
      [{ type: 'change' }],
    );

    await expect(items.nth(0)).toHaveJSProperty('selected', false);

    await setProperty(host, 'multiple', true);
    await setProperty(items.nth(2), 'selected', true);

    await expect(items.nth(1)).toHaveJSProperty('selected', true);
    await expect(items.nth(2)).toHaveJSProperty('selected', true);

    // Down to the last when it stops being `multiple`.
    await setProperty(host, 'multiple', false);

    await expect(items.nth(1)).toHaveJSProperty('selected', false);
    await expect(items.nth(2)).toHaveJSProperty('selected', true);
  },
);

test(
  'stays empty when it stops being `multiple` with nothing selected',
  { tag: '@miscellaneous' },
  async ({ render, page, setProperty }) => {
    await render(
      () =>
        html`<slab-grid-list label="Label" multiple>
          <slab-grid-list-item>One</slab-grid-list-item>
        </slab-grid-list>`,
    );

    const host = page.locator('slab-grid-list');

    await setProperty(host, 'multiple', false);
    await expect(host).toHaveJSProperty('selectedItem', null);
  },
);

test(
  'ignores rows outside it and rows of a Grid List inside it',
  { tag: '@miscellaneous' },
  async ({ render, page, setProperty }) => {
    await render(
      () =>
        html`<slab-grid-list id="outer" label="Outer" selectable>
            <slab-grid-list-item selected label="One">
              <slab-grid-list id="inner" label="Inner" selectable>
                <slab-grid-list-item>Inner</slab-grid-list-item>
              </slab-grid-list>
            </slab-grid-list-item>
          </slab-grid-list>

          <slab-grid-list-item>Outside</slab-grid-list-item>`,
    );

    const one = page.getByRole('row', { name: 'One' });
    const inner = page.getByRole('row', { name: 'Inner' });

    await setProperty(
      page.getByRole('row', { name: 'Outside' }),
      'selected',
      true,
    );

    await expect(one).toHaveJSProperty('selected', true);

    await inner.click();

    await expect(inner).toHaveJSProperty('selected', true);
    await expect(one).toHaveJSProperty('selected', true);
    await expect(inner).toBeFocused();

    // The inner Grid List's rows are its own.
    await page.keyboard.press('ArrowUp');
    await expect(inner).toBeFocused();

    await expect(page.locator('#outer')).toHaveJSProperty('items', [
      await page.locator('slab-grid-list-item').nth(0).elementHandle(),
    ]);
  },
);

test(
  'can be focused programmatically',
  { tag: '@miscellaneous' },
  async ({ callMethod, render, page }) => {
    await render(
      () =>
        html`<slab-grid-list label="Label">
          <slab-grid-list-item>One</slab-grid-list-item>
        </slab-grid-list>`,
    );

    await callMethod(page.locator('slab-grid-list'), 'focus');
    await expect(page.getByRole('row', { name: 'One' })).toBeFocused();
  },
);

test(
  'moves the Tab stop off a row that is disabled or removed',
  { tag: '@miscellaneous' },
  async ({ render, page, setProperty }) => {
    await render(
      () =>
        html`<slab-grid-list label="Label">
          <slab-grid-list-item>One</slab-grid-list-item>
          <slab-grid-list-item>Two</slab-grid-list-item>
          <slab-grid-list-item>Three</slab-grid-list-item>
        </slab-grid-list>`,
    );

    const getRow = (name: string) => page.getByRole('row', { name });

    await getRow('Two').click();
    await expect(getRow('Two')).toHaveAttribute('tabindex', '0');

    await setProperty(
      page.locator('slab-grid-list-item').nth(1),
      'disabled',
      true,
    );

    await expect(getRow('Two')).not.toHaveAttribute('tabindex');
    await expect(getRow('One')).toHaveAttribute('tabindex', '0');

    await getRow('Three').click();

    await getRow('Three').evaluate((element) => {
      element.remove();
    });

    await expect(getRow('One')).toHaveAttribute('tabindex', '0');
  },
);

test(
  'takes controls out of the Tab order, ones added later and ones defined later included',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-grid-list label="Label">
            <slab-grid-list-item label="One">
              One
              <slab-checkbox label="Done"></slab-checkbox>
              <acme-control></acme-control>
              <span tabindex="-1">Span</span>
            </slab-grid-list-item>
          </slab-grid-list>

          <button type="button">After</button>`,
    );

    await expect(page.locator('slab-checkbox')).toHaveAttribute(
      'tabindex',
      '-1',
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

      const button = document.createElement('button');
      button.textContent = 'Added';
      document.querySelector('slab-grid-list-item')?.append(button);
    });

    await expect(page.locator('acme-control')).toHaveAttribute(
      'tabindex',
      '-1',
    );

    await expect(page.getByRole('button', { name: 'Added' })).toHaveAttribute(
      'tabindex',
      '-1',
    );

    await page.keyboard.press('Tab');
    await page.keyboard.press('ArrowRight');
    await expect(page.getByRole('checkbox', { name: 'Done' })).toBeFocused();

    await page.keyboard.press('ArrowRight');
    await expect(page.getByRole('button', { name: 'Control' })).toBeFocused();

    await page.keyboard.press('ArrowRight');
    await expect(page.getByText('Span')).toBeFocused();

    await page.keyboard.press('Tab');
    await expect(page.getByRole('button', { name: 'After' })).toBeFocused();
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
      const gridListPath = '/src/grid-list.ts';
      const itemPath = '/src/grid-list.item.ts';

      interface Module {
        default: CustomElementConstructor;
      }

      const { default: GridList } = (await import(gridListPath)) as Module;
      const { default: GridListItem } = (await import(itemPath)) as Module;

      window.customElements.define('acme-grid-list', class extends GridList {});

      window.customElements.define(
        'acme-grid-list-item',
        class extends GridListItem {},
      );

      document.body.innerHTML = `<acme-grid-list label='Label' selectable><acme-grid-list-item>One</acme-grid-list-item></acme-grid-list>`;
    });

    await expect(page.locator('acme-grid-list')).toBeInTheCustomElementRegistry(
      'acme-grid-list',
    );

    await page.getByRole('row', { name: 'One' }).click();

    await expect(page.getByRole('row', { name: 'One' })).toHaveAttribute(
      'aria-selected',
      'true',
    );
  },
);

test(
  'throws when `label` is undefined',
  { tag: '@miscellaneous' },
  async ({ render }) => {
    await expect(
      render(
        () =>
          html`<slab-grid-list>
            <slab-grid-list-item>One</slab-grid-list-item>
          </slab-grid-list>`,
      ),
    ).rejects.toThrow();
  },
);

test(
  'throws when its default slot is empty',
  { tag: '@miscellaneous' },
  async ({ render }) => {
    await expect(
      render(() => html`<slab-grid-list label="Label"></slab-grid-list>`),
    ).rejects.toThrow();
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
      const gridListPath = '/src/grid-list.class.ts';
      const itemPath = '/src/grid-list.item.class.ts';

      interface Module {
        default: typeof HTMLElement;
      }

      const { default: GridList } = (await import(gridListPath)) as Module;
      const { default: Item } = (await import(itemPath)) as Module;

      const registry = new CustomElementRegistry();

      registry.define('acme-grid-list', GridList);
      registry.define('acme-grid-list-item', Item);

      const host = document.createElement('div');

      document.body.append(host);

      host.attachShadow({
        customElementRegistry: registry,
        mode: 'open',
      }).innerHTML =
        `<acme-grid-list label='Label'><acme-grid-list-item label='One'>One <acme-control></acme-control><acme-control></acme-control></acme-grid-list-item></acme-grid-list>`;

      // A tick, so the Grid List Item has looked for its controls before
      // they're defined.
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
  'takes controls out of the Tab order once they are defined where scoped registries are unsupported',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await page.addInitScript(() => {
      delete (Element.prototype as { customElementRegistry?: unknown })
        .customElementRegistry;
    });

    await render(
      () =>
        html`<slab-grid-list label="Label">
          <slab-grid-list-item label="One">
            One
            <acme-control></acme-control>
          </slab-grid-list-item>
        </slab-grid-list>`,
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

    await expect(page.locator('acme-control')).toHaveAttribute(
      'tabindex',
      '-1',
    );
  },
);

test(
  'renders only the rows in view when virtual',
  { tag: '@miscellaneous' },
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

    await expect(
      page.getByRole('row', { name: 'Pour 0', exact: true }),
    ).toBeVisible();

    await expect(
      page.getByRole('row', { name: 'Pour 999', exact: true }),
    ).toBeHidden();

    // Ten in view plus a few after, rather than all thousand.
    expect(await page.getByRole('row').count()).toBeLessThan(30);

    // As tall as it would be with every row rendered, so the scrollbar is too.
    expect(await grid.evaluate(({ scrollHeight }) => scrollHeight)).toBe(
      20_000,
    );

    await grid.evaluate((element) => {
      element.scrollTop = 10_000;
    });

    const row = page.getByRole('row', { name: 'Pour 500', exact: true });

    await expect(row).toBeInViewport();

    await expect(
      page.getByRole('row', { name: 'Pour 1', exact: true }),
    ).toBeHidden();

    // The first row has the Tab stop, so it's kept for Tab to reach, but it
    // takes no room.
    expect(
      await page
        .getByRole('row', { name: 'Pour 0', exact: true })
        .boundingBox(),
    ).toMatchObject({ height: 1, width: 1 });

    // Where it would be with every row rendered.
    const [gridTop, rowTop] = await Promise.all([
      grid.evaluate((element) => element.getBoundingClientRect().top),
      row.evaluate((element) => element.getBoundingClientRect().top),
    ]);

    expect(rowTop - gridTop).toBe(500 * 20 - 10_000);
  },
);

test(
  'renders rows added to it when virtual',
  { tag: '@miscellaneous' },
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
            <slab-grid-list-item>Pour 0</slab-grid-list-item>
          </slab-grid-list>`,
    );

    await page.locator('slab-grid-list').evaluate((element) => {
      for (let index = 1; index < 100; index++) {
        const item = document.createElement('slab-grid-list-item');
        item.textContent = `Pour ${index}`;
        element.append(item);
      }
    });

    await expect(page.getByRole('grid')).toHaveAttribute(
      'aria-rowcount',
      '100',
    );

    await expect(
      page.getByRole('row', { name: 'Pour 5', exact: true }),
    ).toBeVisible();

    await expect(
      page.getByRole('row', { name: 'Pour 99', exact: true }),
    ).toBeHidden();
  },
);

test(
  'renders every row when virtual is removed',
  { tag: '@miscellaneous' },
  async ({ render, page, setProperty }) => {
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
            ${Array.from({ length: 100 }, (_, index) => {
              return html`<slab-grid-list-item
                >Pour ${index}</slab-grid-list-item
              >`;
            })}
          </slab-grid-list>`,
    );

    const grid = page.getByRole('grid');

    await expect(
      page.getByRole('row', { name: 'Pour 99', exact: true }),
    ).toBeHidden();

    await setProperty(page.locator('slab-grid-list'), 'virtual', false);

    await expect(
      page.getByRole('row', { name: 'Pour 99', exact: true }),
    ).toBeAttached();

    await expect(page.getByRole('row')).toHaveCount(100);
    await expect(grid).not.toHaveAttribute('aria-rowcount');

    await expect(page.getByRole('row').first()).not.toHaveAttribute(
      'aria-rowindex',
    );

    await expect(page.locator('[data-test="spacer"]')).toHaveCount(0);

    // No longer scrolling, so every row is laid out.
    expect(await grid.evaluate(({ scrollHeight }) => scrollHeight)).toBe(
      100 * 20,
    );
  },
);

test(
  'scrolls to its selected row as it loads when virtual, without scrolling the page',
  { tag: '@miscellaneous' },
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

          <div style="block-size: 3000px"></div>

          <slab-grid-list label="Pours" selectable virtual>
            ${Array.from({ length: 1000 }, (_, index) => {
              return html`<slab-grid-list-item ?selected=${index === 700}>
                Pour ${index}
              </slab-grid-list-item>`;
            })}
          </slab-grid-list>`,
    );

    const grid = page.getByRole('grid');

    // Where Tab will land, so it's in view once the page is scrolled to it.
    await expect
      .poll(() => grid.evaluate(({ scrollTop }) => scrollTop))
      .toBe(700 * 20 + 20 - 200);

    expect(await page.evaluate(() => scrollY)).toBe(0);
  },
);
