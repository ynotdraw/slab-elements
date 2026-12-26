import { html } from 'lit';
import { expect, test } from './playwright/test.js';

test('defines itself', { tag: '@miscellaneous' }, async ({ render, page }) => {
  await render(
    () => html`<slab-alert-dialog label="Label"></slab-alert-dialog>`,
  );

  await expect(
    page.locator('slab-alert-dialog'),
  ).toBeInTheCustomElementRegistry('slab-alert-dialog');
});

test(
  'opens as a modal when `open` is set with `modal`',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-alert-dialog label="Label" modal open></slab-alert-dialog>`,
    );

    await expect(page.locator('[data-test="dialog"]:modal')).toBeVisible();

    await expect(page.getByTestId('dialog')).toHaveAttribute(
      'role',
      'alertdialog',
    );
  },
);

// Safari's VoiceOver goes silent in a dialog whose role changes as it opens.
test(
  'has its role and description before it opens',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await render(
      () => html`<slab-alert-dialog label="Label"></slab-alert-dialog>`,
    );

    const dialog = page.getByTestId('dialog');

    await expect(dialog).toBeHidden();
    await expect(dialog).toHaveAttribute('role', 'alertdialog');
    await expect(dialog).toHaveAttribute('aria-describedby', 'description');
  },
);

test(
  'opens non-modally when `show()` is called',
  { tag: '@miscellaneous' },
  async ({ callMethod, render, page }) => {
    await render(
      () => html`<slab-alert-dialog label="Label"></slab-alert-dialog>`,
    );

    await callMethod(page.locator('slab-alert-dialog'), 'show');

    await expect(page.getByTestId('dialog')).toBeVisible();
    await expect(page.locator('[data-test="dialog"]:modal')).toHaveCount(0);

    await expect(page.getByTestId('dialog')).toHaveAttribute(
      'role',
      'alertdialog',
    );
  },
);

test(
  'opens as a modal when `showModal()` is called',
  { tag: '@miscellaneous' },
  async ({ callMethod, render, page }) => {
    await render(
      () => html`<slab-alert-dialog label="Label"></slab-alert-dialog>`,
    );

    await callMethod(page.locator('slab-alert-dialog'), 'showModal');

    await expect(page.locator('[data-test="dialog"]:modal')).toBeVisible();
  },
);

test(
  'treats `closedby="any"` as "closerequest"',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-alert-dialog closedby="any" label="Label" modal open>
        </slab-alert-dialog>`,
    );

    await expect(page.locator('slab-alert-dialog')).toHaveAttribute(
      'closedby',
      'closerequest',
    );

    await expect(page.getByTestId('dialog')).toHaveAttribute(
      'closedby',
      'closerequest',
    );
  },
);

test(
  'passes `closedby="none"` to its dialog',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-alert-dialog closedby="none" label="Label" modal open>
        </slab-alert-dialog>`,
    );

    await expect(page.getByTestId('dialog')).toHaveAttribute(
      'closedby',
      'none',
    );
  },
);

test(
  'takes up a new `cancel-label`',
  { tag: '@miscellaneous' },
  async ({ render, setProperty, page }) => {
    await render(
      () =>
        html`<slab-alert-dialog label="Label" modal open></slab-alert-dialog>`,
    );

    await expect(page.getByTestId('cancel')).toHaveText('Cancel');

    await setProperty(
      page.locator('slab-alert-dialog'),
      'cancelLabel',
      'Keep it',
    );

    await expect(page.getByTestId('cancel')).toHaveText('Keep it');
  },
);

test(
  "matches `:state(open)` while it's open",
  { tag: '@miscellaneous' },
  async ({ render, page, setProperty }) => {
    await render(
      () =>
        html`<slab-alert-dialog label="Label" modal open>
          <button>Delete</button>
        </slab-alert-dialog>`,
    );

    const host = page.locator('slab-alert-dialog');

    await expect
      .poll(() => host.evaluate((element) => element.matches(':state(open)')))
      .toBe(true);

    await setProperty(host, 'open', false);

    await expect
      .poll(() => host.evaluate((element) => element.matches(':state(open)')))
      .toBe(false);
  },
);
