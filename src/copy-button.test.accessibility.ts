import { html } from 'lit';
import { expect, test } from './playwright/test.js';

// A stand-in for the clipboard, which a test can't read back in every
// browser. It's what the page sees as `navigator.clipboard`.
function stubClipboard(isRefused: boolean) {
  Object.defineProperty(navigator, 'clipboard', {
    configurable: true,
    value: {
      writeText: () => {
        return isRefused
          ? Promise.reject(new Error('Refused'))
          : Promise.resolve();
      },
    },
  });
}

test('is accessible', { tag: '@accessibility' }, async ({ render, page }) => {
  await render(
    () =>
      html`<slab-copy-button label="Copy" value="Value"></slab-copy-button>`,
  );

  await expect(page).toBeAccessible('slab-copy-button');
});

test(
  'is a button with a status',
  { tag: '@accessibility' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-copy-button
          copied-label="Copied"
          failed-label="Couldn't copy"
          feedback-duration="2000"
          label="Copy"
          value="Value"
        ></slab-copy-button>`,
    );

    await expect(page.locator('slab-copy-button')).toMatchAriaSnapshot(`
    - button "Copy"
    - status
  `);
  },
);

test('copied', { tag: '@accessibility' }, async ({ render, page }) => {
  await render(
    () =>
      html`<slab-copy-button label="Copy" value="Value"></slab-copy-button>`,
  );

  await page.evaluate(stubClipboard, false);
  await page.getByRole('button', { name: 'Copy' }).click();

  // The button keeps its name. What changed is announced from the status.
  await expect(page.locator('slab-copy-button')).toMatchAriaSnapshot(`
    - button "Copy"
    - status: Copied
  `);
});

test('slot="label"', { tag: '@accessibility' }, async ({ render, page }) => {
  await render(
    () =>
      html`<slab-copy-button label="Copy" value="Value">
        <span slot="label">Copy link <small>example.com</small></span>
      </slab-copy-button>`,
  );

  await expect(page).toBeAccessible('slab-copy-button');
  await page.evaluate(stubClipboard, false);
  await page.getByText('example.com').click();

  // Named by what's slotted, and still so once it's copied.
  await expect(page.locator('slab-copy-button')).toMatchAriaSnapshot(`
    - button "Copy link example.com"
    - status: Copied
  `);
});

test(
  'is named by `label` when what’s in the `label` slot has no text',
  { tag: '@accessibility' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-copy-button label="Label" value="Value">
          <span slot="label"
            ><svg aria-hidden="true" height="16" width="16">
              <text>Hidden</text>
            </svg></span
          >
        </slab-copy-button>`,
    );

    const host = page.locator('slab-copy-button');

    await expect(page).toBeAccessible('slab-copy-button');

    await expect(host).toMatchAriaSnapshot(`
    - button "Label"
    - status
    `);

    // Text added later names it instead, wherever it comes from.
    await page.locator('[slot="label"]').evaluate((element) => {
      element.append('Slotted');
    });

    await expect(page.getByTestId('label-name')).toHaveCount(0);

    await page.locator('[slot="label"]').evaluate((element) => {
      const image = document.createElement('img');

      image.alt = 'Alternative';
      element.replaceChildren(image);
    });

    await expect(page.getByTestId('label-name')).toHaveCount(0);

    await page.locator('[slot="label"]').evaluate((element) => {
      element.replaceChildren();
    });

    await expect(page.getByTestId('label-name')).toHaveText('Label');

    // In a shadow root, as Format Date's is.
    await page.locator('[slot="label"]').evaluate((element) => {
      const child = document.createElement('div');

      child.attachShadow({ mode: 'open' }).textContent = 'Shadow';
      element.append(child);
    });

    await expect(page.getByTestId('label-name')).toHaveCount(0);

    // Back to the text of `label`, which is what's shown.
    await page.locator('[slot="label"]').evaluate((element) => {
      element.remove();
    });

    await expect(page.getByTestId('label-name')).toHaveCount(0);
    await expect(host.getByText('Label')).toBeVisible();
  },
);

test('failed', { tag: '@accessibility' }, async ({ render, page }) => {
  await render(
    () =>
      html`<slab-copy-button label="Copy" value="Value"></slab-copy-button>`,
  );

  await page.evaluate(stubClipboard, true);
  await page.getByRole('button', { name: 'Copy' }).click();

  await expect(page.locator('slab-copy-button')).toMatchAriaSnapshot(`
    - button "Copy"
    - status: Couldn't copy
  `);
});

test('disabled', { tag: '@accessibility' }, async ({ render, page }) => {
  await render(
    () =>
      html`<slab-copy-button
        label="Copy"
        value="Value"
        disabled
      ></slab-copy-button>`,
  );

  await expect(page.getByRole('button', { name: 'Copy' })).toBeDisabled();
});
