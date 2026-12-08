import { html } from 'lit';
import { expect, test } from './playwright/test.js';
import { viteUrl } from './playwright/constants.js';
import type Tree from './tree.js';
import type TreeItem from './tree.item.js';

test('defines itself', { tag: '@miscellaneous' }, async ({ render, page }) => {
  await render(
    () =>
      html`<slab-tree label="Label">
        <slab-tree-item>One</slab-tree-item>
      </slab-tree>`,
  );

  await expect(page.locator('slab-tree')).toBeInTheCustomElementRegistry(
    'slab-tree',
  );
});

test(
  'has every Tree Item in `items`, at every depth',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-tree label="Label">
          <slab-tree-item>
            One
            <slab-tree-item>Two</slab-tree-item>
          </slab-tree-item>
          <slab-tree-item>Three</slab-tree-item>
        </slab-tree>`,
    );

    const texts = await page
      .locator('slab-tree')
      .evaluate<string[], void, Tree>((element) => {
        return element.items.map(({ text }) => text);
      });

    expect(texts).toStrictEqual(['One', 'Two', 'Three']);

    await expect(page.locator('slab-tree')).toHaveJSProperty(
      'selectedItem',
      null,
    );
  },
);

test(
  'selects one Tree Item at a time when they are selected programmatically',
  { tag: '@miscellaneous' },
  async ({ render, page, setProperty }) => {
    await render(
      () =>
        html`<slab-tree label="Label">
          <slab-tree-item selected>
            One
            <slab-tree-item>Two</slab-tree-item>
          </slab-tree-item>
        </slab-tree>`,
    );

    const items = page.locator('slab-tree-item');

    await expect(page.locator('slab-tree')).not.toDispatchEvents(
      () => setProperty(items.nth(1), 'selected', true),
      [{ type: 'change' }],
    );

    await expect(items.nth(0)).toHaveJSProperty('selected', false);
  },
);

test(
  'ignores Tree Items inside other elements',
  { tag: '@miscellaneous' },
  async ({ render, page, setProperty }) => {
    await render(
      () =>
        html`<slab-tree label="Label">
            <slab-tree-item selected>One</slab-tree-item>
          </slab-tree>

          <slab-tree-item>Outside</slab-tree-item>`,
    );

    const items = page.locator('slab-tree-item');

    await setProperty(items.nth(1), 'selected', true);
    await expect(items.nth(0)).toHaveJSProperty('selected', true);
  },
);

test(
  'can be focused programmatically',
  { tag: '@miscellaneous' },
  async ({ callMethod, render, page }) => {
    await render(
      () =>
        html`<slab-tree label="Label">
          <slab-tree-item>One</slab-tree-item>
        </slab-tree>`,
    );

    await callMethod(page.locator('slab-tree'), 'focus');
    await expect(page.getByRole('tree')).toBeFocused();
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
      const treePath = '/src/tree.ts';
      const itemPath = '/src/tree.item.ts';

      interface Module {
        default: CustomElementConstructor;
      }

      const { default: Tree } = (await import(treePath)) as Module;
      const { default: TreeItem } = (await import(itemPath)) as Module;

      window.customElements.define('acme-tree', class extends Tree {});
      window.customElements.define('acme-tree-item', class extends TreeItem {});

      document.body.innerHTML = `<acme-tree label='Label'><acme-tree-item>One<acme-tree-item>Two</acme-tree-item></acme-tree-item></acme-tree>`;
    });

    await expect(page.locator('acme-tree')).toBeInTheCustomElementRegistry(
      'acme-tree',
    );

    await page.getByRole('treeitem', { name: 'One' }).click();

    await expect(page.getByRole('treeitem', { name: 'Two' })).toBeVisible();
  },
);

test(
  'throws when `label` is undefined',
  { tag: '@miscellaneous' },
  async ({ render }) => {
    await expect(
      render(
        () =>
          html`<slab-tree>
            <slab-tree-item>One</slab-tree-item>
          </slab-tree>`,
      ),
    ).rejects.toThrow();
  },
);

test(
  'throws when its default slot is empty',
  { tag: '@miscellaneous' },
  async ({ render }) => {
    await expect(
      render(() => html`<slab-tree label="Label"></slab-tree>`),
    ).rejects.toThrow();
  },
);

test(
  'keeps more than one Tree Item selected when `multiple`, and the last when it stops being',
  { tag: '@miscellaneous' },
  async ({ render, page, setProperty }) => {
    await render(
      () =>
        html`<slab-tree label="Label" multiple>
          <slab-tree-item selected>One</slab-tree-item>
          <slab-tree-item>Two</slab-tree-item>
          <slab-tree-item>Three</slab-tree-item>
        </slab-tree>`,
    );

    const host = page.locator('slab-tree');
    const items = page.locator('slab-tree-item');

    await setProperty(items.nth(2), 'selected', true);

    await expect(items.nth(0)).toHaveJSProperty('selected', true);
    await expect(items.nth(2)).toHaveJSProperty('selected', true);

    await expect(page.getByRole('tree')).toHaveAttribute(
      'aria-multiselectable',
      'true',
    );

    await setProperty(host, 'multiple', false);

    await expect(items.nth(0)).toHaveJSProperty('selected', false);
    await expect(items.nth(2)).toHaveJSProperty('selected', true);

    await expect(page.getByRole('tree')).toHaveAttribute(
      'aria-multiselectable',
      'false',
    );
  },
);

test(
  'stays empty when it stops being `multiple` with nothing selected',
  { tag: '@miscellaneous' },
  async ({ render, page, setProperty }) => {
    await render(
      () =>
        html`<slab-tree label="Label" multiple>
          <slab-tree-item>One</slab-tree-item>
        </slab-tree>`,
    );

    const host = page.locator('slab-tree');

    await setProperty(host, 'multiple', false);
    await expect(host).toHaveJSProperty('selectedItem', null);
  },
);

test(
  'renders only the Tree Items in view when virtual',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<style>
            slab-tree::part(tree) {
              block-size: 200px;
            }

            slab-tree-item::part(label) {
              block-size: 20px;
            }
          </style>

          <slab-tree label="Label" virtual>
            ${Array.from({ length: 1000 }, (_, index) => {
              return html`<slab-tree-item>Item ${index}</slab-tree-item>`;
            })}
          </slab-tree>`,
    );

    const tree = page.getByRole('tree');

    await expect(
      page.getByRole('treeitem', { name: 'Item 0', exact: true }),
    ).toBeVisible();

    await expect(
      page.getByRole('treeitem', { name: 'Item 999', exact: true }),
    ).toBeHidden();

    // Ten in view plus a few after, rather than all thousand.
    expect(await page.getByRole('treeitem').count()).toBeLessThan(30);

    // As tall as it would be with every Tree Item rendered, so the scrollbar
    // is too.
    expect(await tree.evaluate(({ scrollHeight }) => scrollHeight)).toBe(
      20_000,
    );

    await tree.evaluate((element) => {
      element.scrollTop = 10_000;
    });

    const item = page.getByRole('treeitem', { name: 'Item 500', exact: true });

    await expect(item).toBeInViewport();

    await expect(
      page.getByRole('treeitem', { name: 'Item 0', exact: true }),
    ).toBeHidden();

    const [treeTop, itemTop] = await Promise.all([
      tree.evaluate((element) => element.getBoundingClientRect().top),
      item.evaluate((element) => element.getBoundingClientRect().top),
    ]);

    expect(itemTop - treeTop).toBe(0);
  },
);

test(
  'keeps a Tree Item without its label while its children are rendered and it is virtual',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<style>
            slab-tree::part(tree) {
              block-size: 200px;
            }

            slab-tree-item::part(label) {
              block-size: 20px;
            }
          </style>

          <slab-tree label="Label" virtual>
            <slab-tree-item expanded>
              Parent
              ${Array.from({ length: 500 }, (_, index) => {
                return html`<slab-tree-item>Child ${index}</slab-tree-item>`;
              })}
            </slab-tree-item>
            ${Array.from({ length: 500 }, (_, index) => {
              return html`<slab-tree-item>Item ${index}</slab-tree-item>`;
            })}
          </slab-tree>`,
    );

    const tree = page.getByRole('tree');
    const parent = page.getByRole('treeitem', { name: 'Parent' });

    // One for Parent, and one for each of its children.
    expect(await tree.evaluate(({ scrollHeight }) => scrollHeight)).toBe(
      20_020,
    );

    await tree.evaluate((element) => {
      element.scrollTop = 5000;
    });

    const child = page.getByRole('treeitem', {
      name: 'Child 249',
      exact: true,
    });

    await expect(child).toBeInViewport();

    // Its children are inside it, so it's there for them, without its label.
    await expect(parent).toBeAttached();

    expect(
      await parent.evaluate((element) => {
        return element.shadowRoot
          ?.querySelector('[part="label"]')
          ?.checkVisibility();
      }),
    ).toBe(false);

    const [treeTop, childTop] = await Promise.all([
      tree.evaluate((element) => element.getBoundingClientRect().top),
      child.evaluate((element) => element.getBoundingClientRect().top),
    ]);

    expect(childTop - treeTop).toBe(0);

    await tree.evaluate((element) => {
      element.scrollTop = 15_000;
    });

    await expect(
      page.getByRole('treeitem', { name: 'Item 249', exact: true }),
    ).toBeInViewport();

    // Neither it nor its children are rendered, so it isn't laid out.
    await expect(parent).toBeHidden();
  },
);

test(
  'renders the children of a Tree Item expanded when virtual',
  { tag: '@miscellaneous' },
  async ({ render, page, setProperty }) => {
    await render(
      () =>
        html`<style>
            slab-tree::part(tree) {
              block-size: 200px;
            }

            slab-tree-item::part(label) {
              block-size: 20px;
            }
          </style>

          <slab-tree label="Label" virtual>
            <slab-tree-item>
              Parent
              ${Array.from({ length: 500 }, (_, index) => {
                return html`<slab-tree-item>Child ${index}</slab-tree-item>`;
              })}
            </slab-tree-item>
          </slab-tree>`,
    );

    const tree = page.getByRole('tree');

    expect(await tree.evaluate(({ scrollHeight }) => scrollHeight)).toBe(200);

    await setProperty(page.locator('slab-tree-item').first(), 'expanded', true);

    await expect(
      page.getByRole('treeitem', { name: 'Child 0', exact: true }),
    ).toBeVisible();

    await expect(
      page.getByRole('treeitem', { name: 'Child 499', exact: true }),
    ).toBeHidden();

    expect(await tree.evaluate(({ scrollHeight }) => scrollHeight)).toBe(
      10_020,
    );
  },
);

test(
  'renders every Tree Item when virtual is removed',
  { tag: '@miscellaneous' },
  async ({ render, page, setProperty }) => {
    await render(
      () =>
        html`<style>
            slab-tree::part(tree) {
              block-size: 200px;
            }

            slab-tree-item::part(label) {
              block-size: 20px;
            }
          </style>

          <slab-tree label="Label" virtual>
            <slab-tree-item expanded>
              Parent
              ${Array.from({ length: 100 }, (_, index) => {
                return html`<slab-tree-item>Child ${index}</slab-tree-item>`;
              })}
            </slab-tree-item>
          </slab-tree>`,
    );

    await page.getByRole('tree').evaluate((element) => {
      element.scrollTop = 1000;
    });

    const isLabelShown = () => {
      return page
        .getByRole('treeitem', { name: 'Parent' })
        .evaluate((element) => {
          return element.shadowRoot
            ?.querySelector('[part="label"]')
            ?.checkVisibility();
        });
    };

    // Polled, since the scroll is handled a frame or so later, and only then
    // does the virtual Tree stop rendering the rows scrolled past.
    await expect.poll(isLabelShown).toBe(false);

    await setProperty(page.locator('slab-tree'), 'virtual', false);

    await expect.poll(isLabelShown).toBe(true);

    await expect(
      page.getByRole('treeitem', { name: 'Child 99', exact: true }),
    ).toBeVisible();

    await expect(page.getByRole('treeitem')).toHaveCount(101);

    await expect(page.getByRole('treeitem').first()).not.toHaveAttribute(
      'aria-setsize',
    );
  },
);

test(
  'leaves the items of a tree and a listbox nested in it to them',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-tree label="Outer">
          <slab-tree-item expanded>
            One
            <slab-tree-item>
              Two
              <slab-tree label="Inner">
                <slab-tree-item>Three</slab-tree-item>
              </slab-tree>
              <slab-listbox label="Listbox">
                <slab-option>Four</slab-option>
              </slab-listbox>
            </slab-tree-item>
          </slab-tree-item>
        </slab-tree>`,
    );

    const outer = page.locator('slab-tree').first();

    expect(
      await outer.evaluate((element: Tree) => {
        return element.items.map((item) => {
          return item.closest('slab-tree') === element;
        });
      }),
    ).toStrictEqual([true, true]);

    // Their changes are theirs too.
    await page.evaluate(() => {
      for (const element of document.querySelectorAll<
        HTMLElement & {
          disabled: boolean;
        }
      >('slab-tree[label="Inner"] slab-tree-item, slab-option')) {
        element.disabled = true;
      }
    });

    await page.keyboard.press('Tab');
    await page.keyboard.press('End');

    expect(
      await page
        .locator('slab-tree-item')
        .nth(1)
        .evaluate((element) => element.matches(':state(active)')),
    ).toBe(true);
  },
);

test(
  'dispatches "toggle" as a Tree Item expands or collapses, but not as it is first rendered',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await render(() => {
      const events: string[] = [];

      Object.assign(globalThis, { events });

      document.addEventListener('toggle', (event) => {
        const { newState, oldState, target } = event as ToggleEvent;

        events.push(
          `${String((target as Element).getAttribute('aria-label'))} ${oldState} ${newState}`,
        );
      });

      return html`<slab-tree label="Label">
        <slab-tree-item expanded>
          One
          <slab-tree-item>Two</slab-tree-item>
        </slab-tree-item>
      </slab-tree>`;
    });

    const one = page.locator('slab-tree-item').first();

    await one.evaluate((element: TreeItem) => {
      element.expanded = false;
    });

    await one.evaluate((element: TreeItem) => {
      element.expanded = true;
    });

    await expect
      .poll(() =>
        page.evaluate(
          () => (globalThis as unknown as { events: string[] }).events,
        ),
      )
      .toStrictEqual(['One open closed', 'One closed open']);
  },
);

test(
  'shows an `expandable` Tree Item as a parent before it has children',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-tree label="Label">
          <slab-tree-item expandable>One</slab-tree-item>
        </slab-tree>`,
    );

    const one = page.locator('slab-tree-item');

    await expect(one).toHaveAttribute('aria-expanded', 'false');

    expect(
      await one.evaluate((element) => element.matches(':state(parent)')),
    ).toBe(true);

    await one.evaluate((element: TreeItem) => {
      element.expandable = false;
    });

    await expect(one).not.toHaveAttribute('aria-expanded');

    expect(
      await one.evaluate((element) => element.matches(':state(parent)')),
    ).toBe(false);
  },
);

test(
  'shows its `loading` slot where its children go while a Tree Item is `busy`',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-tree label="Label">
          <slab-tree-item expandable expanded>
            One
            <span slot="loading">Loading…</span>
          </slab-tree-item>
        </slab-tree>`,
    );

    const one = page.locator('slab-tree-item');

    await expect(page.getByText('Loading…')).toBeHidden();
    await expect(one).toHaveAttribute('aria-busy', 'false');

    await one.evaluate((element: TreeItem) => {
      element.busy = true;
    });

    await expect(page.getByText('Loading…')).toBeVisible();
    await expect(one).toHaveAttribute('aria-busy', 'true');

    expect(
      await one.evaluate((element) => element.matches(':state(busy)')),
    ).toBe(true);

    // Not while it's collapsed, where its children would be hidden.
    await one.evaluate((element: TreeItem) => {
      element.expanded = false;
    });

    await expect(page.getByText('Loading…')).toBeHidden();

    await one.evaluate((element: TreeItem) => {
      element.busy = false;
      element.expanded = true;
    });

    await expect(page.getByText('Loading…')).toBeHidden();

    expect(
      await one.evaluate((element) => element.matches(':state(busy)')),
    ).toBe(false);
  },
);

test(
  'puts a Tree Item in the default slot when it is moved out of another',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-tree label="Label">
          <slab-tree-item expanded>
            One
            <slab-tree-item>Two</slab-tree-item>
          </slab-tree-item>
        </slab-tree>`,
    );

    const two = page.locator('slab-tree-item').nth(1);

    await expect(two).toHaveAttribute('slot', 'item');

    await two.evaluate((element) => {
      element.closest('slab-tree')?.append(element);
    });

    await expect(two).not.toHaveAttribute('slot');
    await expect(two).toBeVisible();

    // One of the consumer's own is left alone.
    await two.evaluate((element) => {
      const tree = element.parentElement;

      element.slot = 'other';
      element.remove();
      tree?.append(element);
    });

    await expect(two).toHaveAttribute('slot', 'other');
  },
);

test(
  'announces where a moved Tree Item is with `movedLabel`',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-tree label="Label" reorderable>
          <slab-tree-item>One</slab-tree-item>
          <slab-tree-item>
            Two
            <slab-tree-item>Three</slab-tree-item>
          </slab-tree-item>
        </slab-tree>`,
    );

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

    await page.locator('slab-tree').evaluate((element: Tree) => {
      element.movedLabel = (label, parent, position, total) =>
        `${label}, ${String(parent)}, ${position}, ${total}`;
    });

    await page.keyboard.press('Tab');
    await page.keyboard.press('ControlOrMeta+Shift+ArrowDown');
    await page.keyboard.press('ControlOrMeta+Shift+ArrowRight');

    await expect
      .poll(() =>
        page.evaluate(
          () =>
            (globalThis as unknown as { announcements: string[] })
              .announcements,
        ),
      )
      .toStrictEqual(['One, null, 2, 2', 'One, Two, 2, 2']);
  },
);
