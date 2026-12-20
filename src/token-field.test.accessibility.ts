import { html } from 'lit';
import { expect, test } from './playwright/test.js';
import type TokenField from './token-field.js';

test('is accessible', { tag: '@accessibility' }, async ({ render, page }) => {
  await render(
    () =>
      html`<slab-token-field label="Label">
        <div slot="description">Description</div>
      </slab-token-field>`,
  );

  await expect(page).toBeAccessible('slab-token-field');
});

test('label', { tag: '@accessibility' }, async ({ render, page }) => {
  await render(() => html`<slab-token-field label="Label"></slab-token-field>`);

  await expect(page.locator('slab-token-field')).toMatchAriaSnapshot(`
    - textbox "Label"
  `);
});

test(
  'disabled=${true}',
  { tag: '@accessibility' },
  async ({ render, page }) => {
    await render(
      () => html`<slab-token-field label="Label"></slab-token-field>`,
    );

    await page
      .locator('slab-token-field')
      .evaluate<void, void, TokenField>((element) => {
        element.disabled = true;
      });

    await expect(page.locator('slab-token-field')).toMatchAriaSnapshot(`
    - textbox "Label" [disabled]
  `);
  },
);

test(
  'readonly=${true}',
  { tag: '@accessibility' },
  async ({ render, page }) => {
    await render(
      () => html`<slab-token-field label="Label"></slab-token-field>`,
    );

    await page
      .locator('slab-token-field')
      .evaluate<void, void, TokenField>((element) => {
        element.readonly = true;
      });

    await expect(page.locator('slab-token-field')).toMatchAriaSnapshot(`
    - textbox "Label"
  `);
  },
);

test('required', { tag: '@accessibility' }, async ({ render, page }) => {
  await render(() => html`<slab-token-field label="Label"></slab-token-field>`);

  await page
    .locator('slab-token-field')
    .evaluate<void, void, TokenField>((element) => {
      element.required = true;
    });

  await expect(page.locator('slab-token-field')).toMatchAriaSnapshot(`
    - textbox "Label"
  `);
});

test(
  'slot="description"',
  { tag: '@accessibility' },
  async ({ render, page }) => {
    await render(
      () => html`<slab-token-field label="Label"></slab-token-field>`,
    );

    await page.locator('slab-token-field').evaluate((element) => {
      const description = document.createElement('div');

      description.slot = 'description';
      description.textContent = 'Description';
      element.append(description);
    });

    await expect(page.locator('slab-token-field')).toMatchAriaSnapshot(`
    - textbox "Label"
    - text: Description
  `);
  },
);

test(
  'is accessible with its listbox open',
  { tag: '@accessibility' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-token-field label="Label">
          <slab-option value="u1">Ann Lee</slab-option>
          <slab-option-group label="Guests">
            <slab-option value="u2">Bo Chen</slab-option>
          </slab-option-group>
        </slab-token-field>`,
    );

    await page.getByRole('textbox').pressSequentially('Hi @');

    await expect(page.getByRole('listbox')).toBeVisible();
    await expect(page).toBeAccessible('slab-token-field');

    await expect(page.locator('slab-token-field')).toMatchAriaSnapshot(`
      - text: Label
      - textbox "Label": Hi @
      - listbox "Label":
        - option "Ann Lee"
        - group "Guests":
          - option "Bo Chen"
    `);

    // The active Option is pointed at, so screenreaders read it.
    expect(
      await page.getByRole('textbox').evaluate((textarea) => {
        return textarea.ariaActiveDescendantElement?.textContent;
      }),
    ).toBe('Ann Lee');
  },
);

test(
  'reads a token as its text',
  { tag: '@accessibility' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-token-field label="Label">
          <slab-option value="u1">Ann Lee</slab-option>
        </slab-token-field>`,
    );

    await page.getByRole('textbox').pressSequentially('Hi @an');
    await page.keyboard.press('Enter');

    await expect(page.locator('slab-token-field')).toMatchAriaSnapshot(`
      - text: Label
      - textbox "Label": Hi @Ann Lee
    `);
  },
);

test(
  'announces a token as it is added and removed',
  { tag: '@accessibility' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-token-field label="Label">
          <slab-option value="u1">Ann Lee</slab-option>
        </slab-token-field>`,
    );

    // Recorded where `ariaNotify()` is, and from live regions where it isn't.
    await page.evaluate(() => {
      const messages: string[] = [];
      Object.assign(globalThis, { messages });

      Object.defineProperty(Element.prototype, 'ariaNotify', {
        configurable: true,
        value(message: string) {
          messages.push(message);
        },
      });

      Object.defineProperty(Document.prototype, 'ariaNotify', {
        configurable: true,
        value(message: string) {
          messages.push(message);
        },
      });
    });

    await page.getByRole('textbox').pressSequentially('@an');
    await page.keyboard.press('Enter');
    await page.keyboard.press('Backspace');
    await page.keyboard.press('Backspace');

    expect(
      await page.evaluate(
        () => (globalThis as unknown as { messages: string[] }).messages,
      ),
    ).toStrictEqual(['@Ann Lee added', '@Ann Lee removed']);
  },
);

test(
  'takes the words it announces',
  { tag: '@accessibility' },
  async ({ render, page, setProperty }) => {
    await render(
      () =>
        html`<slab-token-field label="Label">
          <slab-option value="u1">Ann Lee</slab-option>
        </slab-token-field>`,
    );

    const host = page.locator('slab-token-field');

    await host.evaluate<void, void, TokenField>((element) => {
      element.addedLabel = (text) => `${text} ajouté`;
      element.removedLabel = (text) => `${text} supprimé`;
    });

    await page.evaluate(() => {
      const messages: string[] = [];
      Object.assign(globalThis, { messages });

      Object.defineProperty(Element.prototype, 'ariaNotify', {
        configurable: true,
        value(message: string) {
          messages.push(message);
        },
      });
    });

    await page.getByRole('textbox').pressSequentially('@an');
    await page.keyboard.press('Enter');
    await page.keyboard.press('Backspace');
    await page.keyboard.press('Backspace');

    expect(
      await page.evaluate(
        () => (globalThis as unknown as { messages: string[] }).messages,
      ),
    ).toStrictEqual(['@Ann Lee ajouté', '@Ann Lee supprimé']);

    await setProperty(host, 'busy', true);

    await expect(
      page.getByRole('listbox', { includeHidden: true }),
    ).toHaveAttribute('aria-busy', 'true');
  },
);
