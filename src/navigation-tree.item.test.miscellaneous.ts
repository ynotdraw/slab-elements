import { html } from 'lit';
import { expect, test } from './playwright/test.js';

test('defines itself', { tag: '@miscellaneous' }, async ({ render, page }) => {
  await render(
    () =>
      html`<slab-navigation-tree-item href="#"
        >Introduction</slab-navigation-tree-item
      >`,
  );

  await expect(
    page.locator('slab-navigation-tree-item'),
  ).toBeInTheCustomElementRegistry('slab-navigation-tree-item');
});

test(
  'sets its states',
  { tag: '@miscellaneous' },
  async ({ render, page, setProperty }) => {
    await render(
      () =>
        html`<slab-navigation-tree-item href="#">
          Components
          <slab-navigation-tree-item href="#">Button</slab-navigation-tree-item>
        </slab-navigation-tree-item>`,
    );

    const host = page.locator('slab-navigation-tree-item').first();
    const child = page.locator('slab-navigation-tree-item').nth(1);

    const states = (locator: typeof host) =>
      locator.evaluate((element) =>
        ['current', 'expanded', 'parent'].filter((state) =>
          element.matches(`:state(${state})`),
        ),
      );

    await expect.poll(() => states(host)).toStrictEqual(['parent']);
    await expect.poll(() => states(child)).toStrictEqual([]);

    await setProperty(host, 'expanded', true);
    await setProperty(host, 'current', true);

    await expect
      .poll(() => states(host))
      .toStrictEqual(['current', 'expanded', 'parent']);

    await test.step('but not `expanded` without children', async () => {
      await setProperty(child, 'expanded', true);
      await expect.poll(() => states(child)).toStrictEqual([]);
    });
  },
);

test(
  'puts each child in a list item of its own, and its label in the row',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-navigation-tree-item href="#" expanded>
          <svg aria-hidden="true"></svg>
          Components
          <slab-navigation-tree-item href="#">Button</slab-navigation-tree-item>
          <slab-navigation-tree-item href="#">Dialog</slab-navigation-tree-item>
        </slab-navigation-tree-item>`,
    );

    const host = page.locator('slab-navigation-tree-item').first();

    expect(
      await host.evaluate((element) =>
        [...element.children].map((child) => child.slot),
      ),
    ).toStrictEqual(['', 'item-0', 'item-1']);
  },
);

test(
  'shows and names its children as they come and go',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-navigation-tree-item href="#" expanded
          >Components</slab-navigation-tree-item
        >`,
    );

    const host = page.locator('slab-navigation-tree-item');

    await expect(page.getByRole('button')).toHaveCount(0);

    await host.evaluate((element) => {
      const child = document.createElement('slab-navigation-tree-item');
      child.setAttribute('href', '#');
      child.textContent = 'Button';
      element.append(child);
    });

    await expect(page.getByRole('link', { name: 'Button' })).toBeVisible();

    await expect(
      page.getByRole('button', { name: 'Components' }),
    ).toHaveAttribute('aria-expanded', 'true');

    await test.step('and names its button after its text', async () => {
      await host.first().evaluate((element) => {
        const bold = document.createElement('b');
        bold.textContent = 'All ';
        element.prepend(bold);
      });

      await expect(
        page.getByRole('button', { name: 'All Components' }),
      ).toBeVisible();
    });

    await host.first().evaluate((element) => {
      element.querySelector('slab-navigation-tree-item')?.remove();
    });

    await expect(page.getByRole('button')).toHaveCount(0);
  },
);

test(
  'takes a slot of its own from a Navigation Tree when moved out to it',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-navigation-tree label="Docs">
          <slab-navigation-tree-item href="#" expanded>
            Components
            <slab-navigation-tree-item href="#"
              >Button</slab-navigation-tree-item
            >
          </slab-navigation-tree-item>
        </slab-navigation-tree>`,
    );

    await page
      .locator('slab-navigation-tree')
      .evaluate((element: HTMLElementTagNameMap['slab-navigation-tree']) => {
        element.append(...element.items.flatMap(({ items }) => items));
      });

    await expect(page.getByRole('link', { name: 'Button' })).toBeVisible();
    await expect(page.getByRole('button')).toHaveCount(0);
  },
);

test(
  'passes `target` to its link',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-navigation-tree-item
          href="https://example.com"
          target="_blank"
          >Example</slab-navigation-tree-item
        >`,
    );

    await expect(page.getByRole('link', { name: 'Example' })).toHaveAttribute(
      'target',
      '_blank',
    );
  },
);

test(
  'focuses its link, or its button, or nothing',
  { tag: '@miscellaneous' },
  async ({ callMethod, render, page }) => {
    await render(
      () =>
        html`<div>
          <slab-navigation-tree-item href="#"
            >Introduction</slab-navigation-tree-item
          >

          <slab-navigation-tree-item>
            Guides
            <slab-navigation-tree-item href="#"
              >Forms</slab-navigation-tree-item
            >
          </slab-navigation-tree-item>

          <slab-navigation-tree-item>Coming soon</slab-navigation-tree-item>
        </div>`,
    );

    const items = page.locator('slab-navigation-tree-item');

    await callMethod(items.nth(0), 'focus');

    await expect(
      page.getByRole('link', { name: 'Introduction' }),
    ).toBeFocused();

    await callMethod(items.nth(1), 'focus');
    await expect(page.getByRole('button', { name: 'Guides' })).toBeFocused();

    await callMethod(items.nth(3), 'focus');
    await expect(page.getByRole('button', { name: 'Guides' })).toBeFocused();
  },
);

test(
  'shows a marker for whether it is expanded, or an icon in its place',
  { tag: '@miscellaneous' },
  async ({ render, page, setProperty }) => {
    await render(
      () =>
        html`<div>
          <slab-navigation-tree-item>
            Guides
            <slab-navigation-tree-item href="#"
              >Forms</slab-navigation-tree-item
            >
          </slab-navigation-tree-item>

          <slab-navigation-tree-item href="#">
            Components
            <span slot="toggle-icon">+</span>
            <slab-navigation-tree-item href="#"
              >Button</slab-navigation-tree-item
            >
          </slab-navigation-tree-item>
        </div>`,
    );

    const guides = page.locator('slab-navigation-tree-item').first();

    const marker = guides.locator('[part~="marker"]').first();

    await expect(marker).toHaveText('▸');

    await setProperty(guides, 'expanded', true);

    await expect(marker).toHaveText('▾');

    await expect(page.getByText('+')).toBeVisible();
  },
);
