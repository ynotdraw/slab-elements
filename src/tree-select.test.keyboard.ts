import { html } from 'lit';
import { expect, test } from './playwright/test.js';

const isActive = (locator: import('@playwright/test').Locator) => {
  return locator.evaluate((element) => element.matches(':state(active)'));
};

for (const key of ['Enter', ' ', 'ArrowDown', 'ArrowUp', 'Alt+ArrowDown']) {
  test(
    `opens on ${key === ' ' ? 'Space' : key}, making its selected Tree Item active and expanding its parents`,
    { tag: '@keyboard' },
    async ({ render, page }) => {
      await render(
        () =>
          html`<slab-tree-select label="Label">
            <slab-tree-item>
              Fruit
              <slab-tree-item>Apple</slab-tree-item>
              <slab-tree-item selected>Banana</slab-tree-item>
            </slab-tree-item>
            <slab-tree-item>Carrot</slab-tree-item>
          </slab-tree-select>`,
      );

      const host = page.locator('slab-tree-select');
      const combobox = page.getByRole('combobox');

      await page.keyboard.press('Tab');
      await page.keyboard.press(key);

      await expect(host).toHaveAttribute('open');
      await expect(combobox).toHaveAttribute('aria-expanded', 'true');
      await expect(page.getByRole('tree')).toBeVisible();

      await expect(page.locator('slab-tree-item').first()).toHaveAttribute(
        'expanded',
      );

      // Opening doesn't move or select anything.
      await expect(host).toHaveJSProperty('value', 'Banana');

      expect(
        await isActive(page.getByRole('treeitem', { name: 'Banana' })),
      ).toBe(true);

      // Focus stays on the combobox, which points at the active Tree Item.
      await expect(combobox).toBeFocused();

      const activeDescendant = await combobox.evaluate((element) => {
        return element.ariaActiveDescendantElement?.getAttribute('aria-label');
      });

      expect(activeDescendant).toBe('Banana');
    },
  );
}

test(
  'makes its first enabled Tree Item active on open when none is selected',
  { tag: '@keyboard' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-tree-select label="Label">
          <slab-tree-item disabled>One</slab-tree-item>
          <slab-tree-item>Two</slab-tree-item>
        </slab-tree-select>`,
    );

    await page.keyboard.press('Tab');
    await page.keyboard.press('Enter');

    expect(await isActive(page.getByRole('treeitem', { name: 'Two' }))).toBe(
      true,
    );
  },
);

test(
  'opens on nothing active when every Tree Item is disabled',
  { tag: '@keyboard' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-tree-select label="Label">
          <slab-tree-item disabled>One</slab-tree-item>
        </slab-tree-select>`,
    );

    await page.keyboard.press('Tab');
    await page.keyboard.press('Enter');

    await expect(page.locator('slab-tree-select')).toHaveAttribute('open');

    // Enter with nothing active does nothing, and leaves it open.
    await page.keyboard.press('Enter');

    await expect(page.locator('slab-tree-select')).toHaveAttribute('open');
  },
);

test(
  'opens and moves to its first or last Tree Item on Home and End',
  { tag: '@keyboard' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-tree-select label="Label">
          <slab-tree-item>One</slab-tree-item>
          <slab-tree-item selected>Two</slab-tree-item>
          <slab-tree-item>Three</slab-tree-item>
        </slab-tree-select>`,
    );

    const host = page.locator('slab-tree-select');

    await page.keyboard.press('Tab');
    await page.keyboard.press('End');

    await expect(host).toHaveAttribute('open');

    expect(await isActive(page.getByRole('treeitem', { name: 'Three' }))).toBe(
      true,
    );

    await page.keyboard.press('Escape');
    await page.keyboard.press('Home');

    await expect(host).toHaveAttribute('open');

    expect(await isActive(page.getByRole('treeitem', { name: 'One' }))).toBe(
      true,
    );
  },
);

test(
  'opens and moves to the Tree Item whose label starts with what is typed',
  { tag: '@keyboard' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-tree-select label="Label">
          <slab-tree-item>Apple</slab-tree-item>
          <slab-tree-item>Banana</slab-tree-item>
          <slab-tree-item>Blueberry</slab-tree-item>
        </slab-tree-select>`,
    );

    const host = page.locator('slab-tree-select');

    await page.keyboard.press('Tab');
    await page.keyboard.type('bl');

    await expect(host).toHaveAttribute('open');

    expect(
      await isActive(page.getByRole('treeitem', { name: 'Blueberry' })),
    ).toBe(true);

    // Typing doesn't select anything.
    await expect(host).toHaveJSProperty('value', '');
  },
);

test(
  'selects the active Tree Item and closes on Enter or Space',
  { tag: '@keyboard' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-tree-select label="Label">
          <slab-tree-item value="one">One</slab-tree-item>
          <slab-tree-item value="two">Two</slab-tree-item>
          <slab-tree-item value="three">Three</slab-tree-item>
        </slab-tree-select>`,
    );

    const host = page.locator('slab-tree-select');

    await page.keyboard.press('Tab');

    await expect(host).toDispatchEvents(async () => {
      await page.keyboard.press('Enter');
      await page.keyboard.press('ArrowDown');
      await page.keyboard.press('Enter');
    }, [
      { type: 'toggle' },
      { type: 'input' },
      { type: 'change' },
      { type: 'toggle' },
    ]);

    await expect(host).toHaveJSProperty('value', 'two');
    await expect(host).not.toHaveAttribute('open');
    await expect(page.getByRole('combobox')).toHaveText('Two');

    await page.keyboard.press(' ');
    await page.keyboard.press('ArrowDown');
    await page.keyboard.press(' ');

    await expect(host).toHaveJSProperty('value', 'three');
    await expect(host).not.toHaveAttribute('open');
  },
);

test(
  'closes on Enter on its selected Tree Item without dispatching anything',
  { tag: '@keyboard' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-tree-select label="Label">
          <slab-tree-item selected>One</slab-tree-item>
        </slab-tree-select>`,
    );

    const host = page.locator('slab-tree-select');

    await page.keyboard.press('Tab');
    await page.keyboard.press('Enter');

    await expect(host).not.toDispatchEvents(
      () => page.keyboard.press('Enter'),
      [{ type: 'change' }],
    );

    await expect(host).not.toHaveAttribute('open');
  },
);

test(
  'expands or collapses a Tree Item with children on Enter or Space, rather than selecting it',
  { tag: '@keyboard' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-tree-select label="Label">
          <slab-tree-item>
            Fruit
            <slab-tree-item>Apple</slab-tree-item>
          </slab-tree-item>
        </slab-tree-select>`,
    );

    const host = page.locator('slab-tree-select');
    const parent = page.locator('slab-tree-item').first();

    await page.keyboard.press('Tab');
    await page.keyboard.press('Enter');

    await expect(host).not.toDispatchEvents(
      () => page.keyboard.press('Enter'),
      [{ type: 'change' }],
    );

    await expect(parent).toHaveAttribute('expanded');
    await expect(host).toHaveAttribute('open');
    await expect(host).toHaveJSProperty('value', '');

    await page.keyboard.press(' ');

    await expect(parent).not.toHaveAttribute('expanded');
    await expect(host).toHaveAttribute('open');

    // Right and Left expand and collapse it too, as in a Tree.
    await page.keyboard.press('ArrowRight');
    await page.keyboard.press('ArrowRight');

    expect(await isActive(page.getByRole('treeitem', { name: 'Apple' }))).toBe(
      true,
    );

    await page.keyboard.press('Enter');

    await expect(host).toHaveJSProperty('value', 'Apple');
    await expect(host).not.toHaveAttribute('open');
  },
);

test(
  'types a Space as part of a label rather than selecting',
  { tag: '@keyboard' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-tree-select label="Label">
          <slab-tree-item>Red apple</slab-tree-item>
          <slab-tree-item>Red grape</slab-tree-item>
        </slab-tree-select>`,
    );

    const host = page.locator('slab-tree-select');

    await page.keyboard.press('Tab');
    await page.keyboard.press('Enter');
    await page.keyboard.type('red g');

    await expect(host).toHaveAttribute('open');
    await expect(host).toHaveJSProperty('value', '');

    expect(
      await isActive(page.getByRole('treeitem', { name: 'Red grape' })),
    ).toBe(true);
  },
);

test(
  'closes without selecting on Escape',
  { tag: '@keyboard' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-tree-select label="Label">
          <slab-tree-item>One</slab-tree-item>
          <slab-tree-item>Two</slab-tree-item>
        </slab-tree-select>`,
    );

    const host = page.locator('slab-tree-select');

    await page.keyboard.press('Tab');
    await page.keyboard.press('Enter');
    await page.keyboard.press('ArrowDown');
    await page.keyboard.press('Escape');

    await expect(host).not.toHaveAttribute('open');
    await expect(host).toHaveJSProperty('value', '');
    await expect(page.getByRole('combobox')).toBeFocused();
  },
);

test(
  'selects the active Tree Item and closes on Tab',
  { tag: '@keyboard' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-tree-select label="Label">
            <slab-tree-item>One</slab-tree-item>
            <slab-tree-item>Two</slab-tree-item>
          </slab-tree-select>

          <button>Button</button>`,
    );

    const host = page.locator('slab-tree-select');

    await page.keyboard.press('Tab');
    await page.keyboard.press('Enter');
    await page.keyboard.press('ArrowDown');

    await expect(host).toDispatchEvents(
      () => page.keyboard.press('Tab'),
      [{ type: 'input' }, { type: 'change' }, { type: 'toggle' }],
    );

    await expect(host).toHaveJSProperty('value', 'Two');
    await expect(host).not.toHaveAttribute('open');
    await expect(page.getByRole('button')).toBeFocused();
  },
);

test(
  'selects the active Tree Item and closes on Alt+ArrowUp',
  { tag: '@keyboard' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-tree-select label="Label">
          <slab-tree-item>
            Fruit
            <slab-tree-item>Apple</slab-tree-item>
          </slab-tree-item>
          <slab-tree-item>Two</slab-tree-item>
        </slab-tree-select>`,
    );

    const host = page.locator('slab-tree-select');

    // Closed, it does nothing.
    await page.keyboard.press('Tab');
    await page.keyboard.press('Alt+ArrowUp');

    await expect(host).not.toHaveAttribute('open');

    // Not on a Tree Item with children, which can't be selected.
    await page.keyboard.press('Enter');
    await page.keyboard.press('Alt+ArrowUp');

    await expect(host).not.toHaveAttribute('open');
    await expect(host).toHaveJSProperty('value', '');

    await page.keyboard.press('Enter');
    await page.keyboard.press('ArrowDown');
    await page.keyboard.press('Alt+ArrowUp');

    await expect(host).toHaveJSProperty('value', 'Two');
    await expect(host).not.toHaveAttribute('open');

    // Not again once it's selected.
    await page.keyboard.press('Enter');

    await expect(host).not.toDispatchEvents(
      () => page.keyboard.press('Alt+ArrowUp'),
      [{ type: 'change' }],
    );
  },
);

test(
  'toggles Tree Items and stays open when `multiple`',
  { tag: '@keyboard' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-tree-select label="Label" multiple>
            <slab-tree-item>
              Fruit
              <slab-tree-item>Apple</slab-tree-item>
              <slab-tree-item>Banana</slab-tree-item>
            </slab-tree-item>
            <slab-tree-item>Carrot</slab-tree-item>
          </slab-tree-select>

          <button>Button</button>`,
    );

    const host = page.locator('slab-tree-select');

    await page.keyboard.press('Tab');
    await page.keyboard.press('Enter');
    await page.keyboard.press('ArrowRight');
    await page.keyboard.press('ArrowDown');
    await page.keyboard.press('Enter');
    await page.keyboard.press('ArrowDown');
    await page.keyboard.press(' ');

    await expect(host).toHaveAttribute('open');
    await expect(host).toHaveJSProperty('values', ['Apple', 'Banana']);
    await expect(page.getByRole('combobox')).toHaveText('Apple, Banana');

    // Control or Command with A selects every one that can be selected, and
    // not Fruit.
    await page.keyboard.press('ControlOrMeta+a');

    await expect(host).toHaveJSProperty('values', [
      'Apple',
      'Banana',
      'Carrot',
    ]);

    await expect(page.locator('slab-tree-item').first()).toHaveJSProperty(
      'selected',
      false,
    );

    // Tab leaves without toggling anything.
    await page.keyboard.press('Tab');

    await expect(host).not.toHaveAttribute('open');

    await expect(host).toHaveJSProperty('values', [
      'Apple',
      'Banana',
      'Carrot',
    ]);
  },
);

test(
  'skips Tree Items with children when selecting a range when `multiple`',
  { tag: '@keyboard' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-tree-select label="Label" multiple>
          <slab-tree-item>One</slab-tree-item>
          <slab-tree-item expanded>
            Fruit
            <slab-tree-item>Apple</slab-tree-item>
          </slab-tree-item>
        </slab-tree-select>`,
    );

    const host = page.locator('slab-tree-select');

    await page.keyboard.press('Tab');
    await page.keyboard.press('Enter');
    await page.keyboard.press(' ');
    await page.keyboard.press('ArrowDown');
    await page.keyboard.press('ArrowDown');
    await page.keyboard.press('Shift+ ');

    await expect(host).toHaveJSProperty('values', ['One', 'Apple']);

    // Shift with an arrow moves without toggling a Tree Item with children.
    // Every one is selected, so Control or Command with A selects none.
    await page.keyboard.press('ControlOrMeta+a');
    await page.keyboard.press('Shift+ArrowUp');

    await expect(host).toHaveJSProperty('values', []);

    expect(await isActive(page.getByRole('treeitem', { name: 'Fruit' }))).toBe(
      true,
    );

    await page.keyboard.press('Shift+ArrowUp');

    await expect(host).toHaveJSProperty('values', ['One']);
  },
);

test(
  'leaves other modified keys alone when closed',
  { tag: '@keyboard' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-tree-select label="Label">
          <slab-tree-item>One</slab-tree-item>
        </slab-tree-select>`,
    );

    const host = page.locator('slab-tree-select');

    await page.keyboard.press('Tab');
    await page.keyboard.press('ControlOrMeta+ArrowDown');
    await page.keyboard.press('Shift+Tab');
    await page.keyboard.press('Tab');
    await page.keyboard.press('Escape');
    await page.keyboard.press('PageDown');

    await expect(host).not.toHaveAttribute('open');
  },
);

test(
  'expands and collapses with the arrow keys reversed when right to left',
  { tag: '@keyboard' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-tree-select label="Label" dir="rtl">
          <slab-tree-item>
            Fruit
            <slab-tree-item>Apple</slab-tree-item>
          </slab-tree-item>
        </slab-tree-select>`,
    );

    const parent = page.locator('slab-tree-item').first();

    await page.keyboard.press('Tab');
    await page.keyboard.press('Enter');
    await page.keyboard.press('ArrowLeft');

    await expect(parent).toHaveAttribute('expanded');

    await page.keyboard.press('ArrowRight');

    await expect(parent).not.toHaveAttribute('expanded');
  },
);
