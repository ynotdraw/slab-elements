import { html } from 'lit';
import { expect, test } from './playwright/test.js';
import { viteUrl } from './playwright/constants.js';

test('defines itself', { tag: '@miscellaneous' }, async ({ render, page }) => {
  await render(
    () =>
      html`<slab-button-group label="Label">
        <button>One</button>
      </slab-button-group>`,
  );

  await expect(
    page.locator('slab-button-group'),
  ).toBeInTheCustomElementRegistry('slab-button-group');
});

test(
  'reflects `orientation`',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-button-group label="Label">
          <button>One</button>
        </slab-button-group>`,
    );

    const group = page.locator('slab-button-group');

    const orientation = await group.evaluate(
      (element: HTMLElementTagNameMap['slab-button-group']) => {
        return element.orientation;
      },
    );

    expect(orientation).toBe('horizontal');

    await group.evaluate(
      (element: HTMLElementTagNameMap['slab-button-group']) => {
        element.orientation = 'vertical';
      },
    );

    await expect(group).toHaveAttribute('orientation', 'vertical');
  },
);

test(
  'can be extended and registered under another tag name',
  { tag: '@miscellaneous' },
  async ({ page }) => {
    await page.goto(viteUrl);

    await page.evaluate(async () => {
      // In a variable rather than written inline: TypeScript resolves a
      // literal specifier as a module, and this is a path the dev server
      // serves rather than one TypeScript can resolve.
      const buttonGroupPath = '/src/button-group.ts';

      const { default: ButtonGroup } = (await import(buttonGroupPath)) as {
        default: CustomElementConstructor;
      };

      window.customElements.define(
        'acme-button-group',
        class extends ButtonGroup {},
      );

      document.body.innerHTML = `<acme-button-group label='Label'><button>One</button></acme-button-group>`;
    });

    await expect(
      page.locator('acme-button-group'),
    ).toBeInTheCustomElementRegistry('acme-button-group');

    await expect(page.getByRole('group', { name: 'Label' })).toBeVisible();
  },
);

test(
  'throws when `label` is undefined',
  { tag: '@miscellaneous' },
  async ({ render }) => {
    await expect(
      render(
        () =>
          html`<slab-button-group>
            <button>One</button>
          </slab-button-group>`,
      ),
    ).rejects.toThrow();
  },
);

test(
  'throws when its default slot is empty',
  { tag: '@miscellaneous' },
  async ({ render }) => {
    await expect(
      render(() => html`<slab-button-group label="Label"></slab-button-group>`),
    ).rejects.toThrow();
  },
);
