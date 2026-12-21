import { html } from 'lit';
import { expect, test } from './playwright/test.js';

test('is accessible', { tag: '@accessibility' }, async ({ render, page }) => {
  await render(
    () =>
      html`<slab-navigation-tree label="Docs">
        <slab-navigation-tree-item href="#"
          >Introduction</slab-navigation-tree-item
        >

        <slab-navigation-tree-item href="#">
          Components
          <slab-navigation-tree-item href="#">Button</slab-navigation-tree-item>
        </slab-navigation-tree-item>

        <slab-navigation-tree-item>
          Guides
          <slab-navigation-tree-item href="#">Forms</slab-navigation-tree-item>
        </slab-navigation-tree-item>

        <slab-navigation-tree-item>Coming soon</slab-navigation-tree-item>
      </slab-navigation-tree>`,
  );

  await expect(page).toBeAccessible('slab-navigation-tree');
});

test(
  'is accessible when expanded',
  { tag: '@accessibility' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-navigation-tree label="Docs">
          <slab-navigation-tree-item href="#" expanded>
            Components
            <slab-navigation-tree-item href="#" current
              >Button</slab-navigation-tree-item
            >
          </slab-navigation-tree-item>

          <slab-navigation-tree-item expanded>
            Guides
            <slab-navigation-tree-item href="#"
              >Forms</slab-navigation-tree-item
            >
          </slab-navigation-tree-item>
        </slab-navigation-tree>`,
    );

    await expect(page).toBeAccessible('slab-navigation-tree');
  },
);

test(
  'is a navigation of nested lists of links and buttons',
  { tag: '@accessibility' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-navigation-tree label="Docs">
          <slab-navigation-tree-item href="#intro"
            >Introduction</slab-navigation-tree-item
          >

          <slab-navigation-tree-item href="#components" expanded>
            Components
            <slab-navigation-tree-item href="#button" current
              >Button</slab-navigation-tree-item
            >
            <slab-navigation-tree-item href="#dialog"
              >Dialog</slab-navigation-tree-item
            >
          </slab-navigation-tree-item>

          <slab-navigation-tree-item>
            Guides
            <slab-navigation-tree-item href="#forms"
              >Forms</slab-navigation-tree-item
            >
          </slab-navigation-tree-item>

          <slab-navigation-tree-item>Coming soon</slab-navigation-tree-item>
        </slab-navigation-tree>`,
    );

    await expect(page.locator('slab-navigation-tree')).toMatchAriaSnapshot(`
      - navigation "Docs":
        - list:
          - listitem:
            - link "Introduction":
              - /url: "#intro"
          - listitem:
            - link "Components":
              - /url: "#components"
            - button "Components" [expanded]
            - list:
              - listitem:
                - link "Button":
                  - /url: "#button"
              - listitem:
                - link "Dialog":
                  - /url: "#dialog"
          - listitem:
            - button "Guides" [expanded=false]
          - listitem: Coming soon
    `);

    await expect(page.getByRole('link', { name: 'Button' })).toHaveAttribute(
      'aria-current',
      'page',
    );

    await expect(page.getByRole('link', { name: 'Dialog' })).toHaveAttribute(
      'aria-current',
      'false',
    );
  },
);

test(
  'controls its children from its button',
  { tag: '@accessibility' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-navigation-tree label="Docs">
          <slab-navigation-tree-item href="#">
            Components
            <slab-navigation-tree-item href="#"
              >Button</slab-navigation-tree-item
            >
          </slab-navigation-tree-item>
        </slab-navigation-tree>`,
    );

    const button = page.getByRole('button', { name: 'Components' });

    await expect(button).toHaveAttribute('aria-controls', 'group');

    // `aria-controls` points into the same shadow root.
    expect(
      await button.evaluate((element) => {
        const root = element.getRootNode() as ShadowRoot;
        return root.querySelector('#group')?.getAttribute('part');
      }),
    ).toBe('group');
  },
);

test(
  'names the button beside its link from its own text, not its children',
  { tag: '@accessibility' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-navigation-tree label="Docs">
          <slab-navigation-tree-item href="#">
            <!-- A comment -->
            Getting
            <svg slot="toggle-icon" aria-hidden="true"></svg>
            started
            <slab-navigation-tree-item href="#"
              >Install</slab-navigation-tree-item
            >
          </slab-navigation-tree-item>
        </slab-navigation-tree>`,
    );

    await expect(
      page.getByRole('button', { name: 'Getting started', exact: true }),
    ).toBeVisible();

    await expect(
      page.locator('slab-navigation-tree-item').first(),
    ).toHaveJSProperty('text', 'Getting started');
  },
);

test(
  'hides its marker from the accessibility tree',
  { tag: '@accessibility' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-navigation-tree label="Docs">
          <slab-navigation-tree-item>
            Guides
            <slab-navigation-tree-item href="#"
              >Forms</slab-navigation-tree-item
            >
          </slab-navigation-tree-item>
        </slab-navigation-tree>`,
    );

    await expect(
      page.getByRole('button', { name: 'Guides', exact: true }),
    ).toBeVisible();
  },
);
