import { html } from 'lit';
import { expect, test, type Page } from './playwright/test.js';
import type Tree from './tree.class.js';
import type TreeItem from './tree.item.class.js';

test(
  'selects a Tree Item and expands or collapses it when it is clicked',
  { tag: '@mouse' },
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

    const host = page.locator('slab-tree');
    const one = page.getByRole('treeitem', { name: 'One' });

    await expect(host).toDispatchEvents(
      () => one.locator('[part="label"]').first().click(),
      [{ type: 'change', bubbles: true, cancelable: false, composed: true }],
    );

    await expect(one).toHaveJSProperty('selected', true);
    await expect(one).toHaveAttribute('aria-expanded', 'true');

    const two = page.getByRole('treeitem', { name: 'Two' });

    // The child rather than the parent it's in.
    await two.click();

    await expect(two).toHaveJSProperty('selected', true);
    await expect(one).toHaveJSProperty('selected', false);
    await expect(one).toHaveAttribute('aria-expanded', 'true');

    await one.locator('[part="label"]').first().click();
    await expect(one).toHaveAttribute('aria-expanded', 'false');

    // A Tree Item without children is only selected.
    await page.getByRole('treeitem', { name: 'Three' }).click();

    await expect(
      page.getByRole('treeitem', { name: 'Three' }),
    ).not.toHaveAttribute('aria-expanded');
  },
);

test(
  'does not select a disabled Tree Item when it is clicked',
  { tag: '@mouse' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-tree label="Label">
          <slab-tree-item disabled>One</slab-tree-item>
        </slab-tree>`,
    );

    const host = page.locator('slab-tree');

    // Forced because Playwright won't click what's `aria-disabled`.
    await expect(host).not.toDispatchEvents(
      () => page.getByRole('treeitem').click({ force: true }),
      [{ type: 'change' }],
    );
  },
);

test(
  'toggles a Tree Item when it is clicked when `multiple`',
  { tag: '@mouse' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-tree label="Label" multiple>
          <slab-tree-item>One</slab-tree-item>
          <slab-tree-item>Two</slab-tree-item>
        </slab-tree>`,
    );

    const one = page.getByRole('treeitem', { name: 'One' });
    const two = page.getByRole('treeitem', { name: 'Two' });

    await one.click();
    await two.click();

    await expect(one).toHaveJSProperty('selected', true);
    await expect(two).toHaveJSProperty('selected', true);

    await one.click();
    await expect(one).toHaveJSProperty('selected', false);
  },
);

// The Tree's structure, such as "One(Two, Three), Four".
function getStructure(page: Page) {
  return page.locator('slab-tree').evaluate((tree) => {
    const outline = (element: Element): string =>
      [...element.children]
        .filter((child) => child.localName === 'slab-tree-item')
        .map((child) => {
          const text = (child as TreeItem).text;
          const children = outline(child);

          return children ? `${text}(${children})` : text;
        })
        .join(', ');

    return outline(tree);
  });
}

// A point on a Tree Item's label, `fraction` of the way down it.
async function getPoint(page: Page, name: string, fraction: number) {
  return page
    .getByRole('treeitem', { name, exact: true })
    .locator('[part="label"]')
    .first()
    .evaluate((label, fraction) => {
      const { height, left, top, width } = label.getBoundingClientRect();
      return { x: left + width / 2, y: top + height * fraction };
    }, fraction);
}

// A stand-in for `ariaNotify()`, since not every browser has one, and a real
// one can't be listened to. Runs in the page, passed to `evaluate()`.
function recordAnnouncements() {
  const announcements: string[] = [];

  Object.assign(globalThis, { announcements });

  Object.defineProperty(Element.prototype, 'ariaNotify', {
    configurable: true,
    value(message: string) {
      announcements.push(message);
    },
  });
}

function getAnnouncements() {
  return (globalThis as unknown as { announcements: string[] }).announcements;
}

async function drag(
  page: Page,
  from: { x: number; y: number },
  to: { x: number; y: number },
) {
  await page.mouse.move(from.x, from.y);
  await page.mouse.down();
  await page.mouse.move(to.x, to.y, { steps: 5 });
}

test(
  'moves a Tree Item before, after or inside another when it is dragged there when `reorderable`',
  { tag: '@mouse' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-tree label="Label" reorderable>
          <slab-tree-item>One</slab-tree-item>
          <slab-tree-item>Two</slab-tree-item>
          <slab-tree-item>
            Three
            <slab-tree-item>Four</slab-tree-item>
          </slab-tree-item>
        </slab-tree>`,
    );

    await page.evaluate(recordAnnouncements);

    const one = page.getByRole('treeitem', { name: 'One' });
    const two = page.getByRole('treeitem', { name: 'Two' });

    // Inside Three, as its last child, from Two's middle.
    await drag(
      page,
      await getPoint(page, 'One', 0.5),
      await getPoint(page, 'Three', 0.5),
    );

    expect(
      await one.evaluate((element) => element.matches(':state(grabbed)')),
    ).toBe(true);

    expect(
      await page
        .getByRole('treeitem', { name: 'Three' })
        .evaluate((element) => element.matches(':state(drop-inside)')),
    ).toBe(true);

    await expect(one).toDispatchEvents(
      () => page.mouse.up(),
      [{ type: 'move', bubbles: true, cancelable: false, composed: true }],
    );

    expect(await getStructure(page)).toBe('Two, Three(Four, One)');
    await expect(one).toHaveAttribute('slot', 'item');

    await expect(page.locator('slab-tree')).toHaveJSProperty(
      'selectedItem',
      null,
    );

    expect(
      await one.evaluate((element) => element.matches(':state(grabbed)')),
    ).toBe(false);

    expect(
      await page
        .getByRole('treeitem', { name: 'Three' })
        .evaluate((element) => element.matches(':state(drop-inside)')),
    ).toBe(false);

    // Before Two, from Two's top quarter, back out to the top.
    await drag(
      page,
      await getPoint(page, 'One', 0.5),
      await getPoint(page, 'Two', 0.1),
    );

    expect(
      await two.evaluate((element) => element.matches(':state(drop-before)')),
    ).toBe(true);

    await page.mouse.up();
    expect(await getStructure(page)).toBe('One, Two, Three(Four)');
    await expect(one).not.toHaveAttribute('slot');

    // After Two, from its bottom quarter.
    await drag(
      page,
      await getPoint(page, 'One', 0.5),
      await getPoint(page, 'Two', 0.9),
    );

    expect(
      await two.evaluate((element) => element.matches(':state(drop-after)')),
    ).toBe(true);

    await page.mouse.up();
    expect(await getStructure(page)).toBe('Two, One, Three(Four)');

    // Below Three's label is its first child, Four, now that it's expanded.
    await drag(
      page,
      await getPoint(page, 'One', 0.5),
      await getPoint(page, 'Three', 0.9),
    );

    await page.mouse.up();
    expect(await getStructure(page)).toBe('Two, Three(One, Four)');

    await expect
      .poll(() => page.evaluate(getAnnouncements))
      .toStrictEqual([
        'One moved to position 2 of 2 in Three',
        'One moved to position 1 of 3',
        'One moved to position 2 of 3',
        'One moved to position 1 of 2 in Three',
      ]);

    // A drag isn't a click, so nothing was selected along the way.
    await expect(page.locator('slab-tree')).toHaveJSProperty(
      'selectedItem',
      null,
    );
  },
);

test(
  'does not move a Tree Item dropped where it was, on itself, inside a disabled one or outside every label when `reorderable`',
  { tag: '@mouse' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-tree label="Label" reorderable>
          <slab-tree-item expanded>
            One
            <slab-tree-item>Two</slab-tree-item>
          </slab-tree-item>
          <slab-tree-item disabled>Three</slab-tree-item>
        </slab-tree>`,
    );

    const host = page.locator('slab-tree');
    const one = await getPoint(page, 'One', 0.5);

    // On itself, and on its own child.
    await drag(page, one, { x: one.x, y: one.y + 6 });

    await expect(host).not.toDispatchEvents(
      () => page.mouse.up(),
      [{ type: 'move' }],
    );

    await drag(page, one, await getPoint(page, 'Two', 0.5));

    await expect(host).not.toDispatchEvents(
      () => page.mouse.up(),
      [{ type: 'move' }],
    );

    // Inside a disabled one.
    await drag(page, one, await getPoint(page, 'Three', 0.5));

    await expect(host).not.toDispatchEvents(
      () => page.mouse.up(),
      [{ type: 'move' }],
    );

    // Where it already is: below One's label, which is before One's first
    // child, Two itself.
    await drag(
      page,
      await getPoint(page, 'Two', 0.5),
      await getPoint(page, 'One', 0.9),
    );

    await expect(host).not.toDispatchEvents(
      () => page.mouse.up(),
      [{ type: 'move' }],
    );

    // Below every label.
    const three = await getPoint(page, 'Three', 1);
    await drag(page, one, { x: three.x, y: three.y + 50 });

    await expect(host).not.toDispatchEvents(
      () => page.mouse.up(),
      [{ type: 'move' }],
    );

    expect(await getStructure(page)).toBe('One(Two), Three');
  },
);

test(
  'does not drag a disabled Tree Item, or by its children, or when not `reorderable`',
  { tag: '@mouse' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-tree label="Label">
          <slab-tree-item>One</slab-tree-item>
          <slab-tree-item disabled>Two</slab-tree-item>
          <slab-tree-item>Three</slab-tree-item>
        </slab-tree>`,
    );

    const host = page.locator('slab-tree');

    await drag(
      page,
      await getPoint(page, 'One', 0.5),
      await getPoint(page, 'Three', 0.9),
    );

    await expect(host).not.toDispatchEvents(
      () => page.mouse.up(),
      [{ type: 'move' }],
    );

    await host.evaluate((element: Tree) => {
      element.reorderable = true;
    });

    await drag(
      page,
      await getPoint(page, 'Two', 0.5),
      await getPoint(page, 'Three', 0.9),
    );

    await expect(host).not.toDispatchEvents(
      () => page.mouse.up(),
      [{ type: 'move' }],
    );

    // The right button.
    const one = await getPoint(page, 'One', 0.5);
    await page.mouse.move(one.x, one.y);
    await page.mouse.down({ button: 'right' });
    await page.mouse.move(one.x, one.y + 40, { steps: 5 });

    await expect(host).not.toDispatchEvents(
      () => page.mouse.up({ button: 'right' }),
      [{ type: 'move' }],
    );

    expect(await getStructure(page)).toBe('One, Two, Three');
  },
);

test(
  'selects a Tree Item that is pressed without moving when `reorderable`',
  { tag: '@mouse' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-tree label="Label" reorderable>
          <slab-tree-item>
            One
            <slab-tree-item>Two</slab-tree-item>
          </slab-tree-item>
        </slab-tree>`,
    );

    const one = page.getByRole('treeitem', { name: 'One' });

    await one.locator('[part="label"]').first().click();

    await expect(page.getByRole('tree')).toBeFocused();
    await expect(one).toHaveJSProperty('selected', true);
    await expect(one).toHaveAttribute('aria-expanded', 'true');
  },
);

test(
  'puts a dragged Tree Item back when Escape is pressed when `reorderable`',
  { tag: '@mouse' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-tree label="Label" reorderable>
          <slab-tree-item>One</slab-tree-item>
          <slab-tree-item>Two</slab-tree-item>
        </slab-tree>`,
    );

    const host = page.locator('slab-tree');

    await drag(
      page,
      await getPoint(page, 'One', 0.5),
      await getPoint(page, 'Two', 0.9),
    );

    await page.keyboard.press('Escape');

    await expect(host).not.toDispatchEvents(
      () => page.mouse.up(),
      [{ type: 'move' }],
    );

    expect(await getStructure(page)).toBe('One, Two');

    expect(
      await page
        .getByRole('treeitem', { name: 'Two' })
        .evaluate((element) => element.matches(':state(drop-after)')),
    ).toBe(false);
  },
);
