import { html } from 'lit';
import { expect, test } from './playwright/test.js';

test('defines itself', { tag: '@miscellaneous' }, async ({ render, page }) => {
  await render(
    () =>
      html`<slab-navigation-tree label="Docs">
        <slab-navigation-tree-item href="#"
          >Introduction</slab-navigation-tree-item
        >
      </slab-navigation-tree>`,
  );

  await expect(
    page.locator('slab-navigation-tree'),
  ).toBeInTheCustomElementRegistry('slab-navigation-tree');
});

test(
  'throws when `label` is undefined',
  { tag: '@miscellaneous' },
  async ({ render }) => {
    await expect(
      render(
        () =>
          html`<slab-navigation-tree>
            <slab-navigation-tree-item href="#"
              >Introduction</slab-navigation-tree-item
            >
          </slab-navigation-tree>`,
      ),
    ).rejects.toThrow();
  },
);

test(
  'has its top-level items as `items`',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-navigation-tree label="Docs">
          <a href="#">Home</a>

          <slab-navigation-tree-item href="#">
            Components
            <slab-navigation-tree-item href="#"
              >Button</slab-navigation-tree-item
            >
          </slab-navigation-tree-item>

          <slab-navigation-tree-item href="#"
            >Releases</slab-navigation-tree-item
          >
        </slab-navigation-tree>`,
    );

    expect(
      await page
        .locator('slab-navigation-tree')
        .evaluate((element: HTMLElementTagNameMap['slab-navigation-tree']) =>
          element.items.map(({ text }) => text),
        ),
    ).toStrictEqual(['Components', 'Releases']);
  },
);

test(
  'expands the items the current one is in, and marks them',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-navigation-tree label="Docs">
          <slab-navigation-tree-item href="#">
            Components
            <slab-navigation-tree-item href="#">
              Forms
              <slab-navigation-tree-item href="#" current
                >Checkbox</slab-navigation-tree-item
              >
            </slab-navigation-tree-item>
          </slab-navigation-tree-item>

          <slab-navigation-tree-item href="#">
            Guides
            <slab-navigation-tree-item href="#"
              >Theming</slab-navigation-tree-item
            >
          </slab-navigation-tree-item>
        </slab-navigation-tree>`,
    );

    const items = page.locator('slab-navigation-tree-item');
    const components = items.nth(0);
    const forms = items.nth(1);
    const checkbox = items.nth(2);
    const guides = items.nth(3);

    const matches = (locator: typeof items, state: string) =>
      locator.evaluate(
        (element, state) => element.matches(`:state(${state})`),
        state,
      );

    await expect(page.getByRole('link', { name: 'Checkbox' })).toBeVisible();
    await expect(components).toHaveJSProperty('expanded', true);
    await expect(forms).toHaveJSProperty('expanded', true);
    await expect(guides).toHaveJSProperty('expanded', false);

    await expect.poll(() => matches(checkbox, 'current')).toBe(true);
    await expect.poll(() => matches(components, 'current-ancestor')).toBe(true);
    await expect.poll(() => matches(forms, 'current-ancestor')).toBe(true);
    await expect.poll(() => matches(guides, 'current-ancestor')).toBe(false);
    await expect.poll(() => matches(checkbox, 'current-ancestor')).toBe(false);
  },
);

test(
  'moves its marks, and expands, when another item becomes current',
  { tag: '@miscellaneous' },
  async ({ render, page, setProperty }) => {
    await render(
      () =>
        html`<slab-navigation-tree label="Docs">
          <slab-navigation-tree-item href="#">
            Components
            <slab-navigation-tree-item href="#" current
              >Button</slab-navigation-tree-item
            >
          </slab-navigation-tree-item>

          <slab-navigation-tree-item href="#">
            Guides
            <slab-navigation-tree-item href="#"
              >Theming</slab-navigation-tree-item
            >
          </slab-navigation-tree-item>
        </slab-navigation-tree>`,
    );

    const items = page.locator('slab-navigation-tree-item');
    const components = items.nth(0);
    const guides = items.nth(2);

    const matches = (locator: typeof items, state: string) =>
      locator.evaluate(
        (element, state) => element.matches(`:state(${state})`),
        state,
      );

    await setProperty(items.nth(1), 'current', false);
    await setProperty(items.nth(3), 'current', true);

    await expect(guides).toHaveJSProperty('expanded', true);

    await expect(page.getByRole('link', { name: 'Theming' })).toHaveAttribute(
      'aria-current',
      'page',
    );

    await expect.poll(() => matches(guides, 'current-ancestor')).toBe(true);

    await expect
      .poll(() => matches(components, 'current-ancestor'))
      .toBe(false);

    await test.step("and leaves the old one's parent expanded", async () => {
      await expect(components).toHaveJSProperty('expanded', true);
    });
  },
);
