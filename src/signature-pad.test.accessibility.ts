import { html } from 'lit';
import { expect, test } from './playwright/test.js';

test('is accessible', { tag: '@accessibility' }, async ({ render, page }) => {
  await render(
    () =>
      html`<slab-signature-pad label="Label">
        <div slot="description">Description</div>
      </slab-signature-pad>`,
  );

  await expect(page).toBeAccessible('slab-signature-pad');
});

test(
  'is accessible once signed and invalid',
  { tag: '@accessibility' },
  async ({ callMethod, render, page, setProperty }) => {
    await render(
      () => html`<slab-signature-pad label="Label"></slab-signature-pad>`,
    );

    const host = page.locator('slab-signature-pad');

    await setProperty(host, 'strokes', [[{ x: 1, y: 1 }]]);
    await callMethod(host, 'setCustomValidity', 'Message');
    await callMethod(host, 'reportValidity');

    await expect(page).toBeAccessible('slab-signature-pad');
  },
);

test('label', { tag: '@accessibility' }, async ({ render, page }) => {
  await render(
    () => html`<slab-signature-pad label="Label"></slab-signature-pad>`,
  );

  await expect(page.locator('slab-signature-pad')).toMatchAriaSnapshot(`
    - text: Label
    - application /^Label/
    - button "Clear signature" [disabled]
  `);

  await expect(page.getByRole('application')).toHaveAccessibleDescription(
    'Empty',
  );
});

test(
  'says whether it is signed in its description',
  { tag: '@accessibility' },
  async ({ render, page, setProperty }) => {
    await render(
      () =>
        html`<slab-signature-pad label="Label">
          <div slot="description">Description</div>
        </slab-signature-pad>`,
    );

    const pad = page.getByRole('application', { name: 'Label' });

    await expect(pad).toHaveAccessibleDescription('Empty Description');

    await setProperty(page.locator('slab-signature-pad'), 'strokes', [
      [{ x: 1, y: 1 }],
    ]);

    await expect(pad).toHaveAccessibleDescription('Signed Description');
    await expect(page.getByRole('button')).toBeEnabled();
  },
);

test(
  'empty-label, signed-label and clear-label',
  { tag: '@accessibility' },
  async ({ render, page, setProperty }) => {
    await render(
      () =>
        html`<slab-signature-pad
          label="Signature"
          clear-label="Effacer"
          empty-label="Vide"
          signed-label="Signé"
        ></slab-signature-pad>`,
    );

    const pad = page.getByRole('application', { name: 'Signature' });

    await expect(pad).toHaveAccessibleDescription('Vide');

    await setProperty(page.locator('slab-signature-pad'), 'strokes', [
      [{ x: 1, y: 1 }],
    ]);

    await expect(pad).toHaveAccessibleDescription('Signé');

    // Described by the label, so a page with more than one pad can tell
    // their buttons apart.
    const button = page.getByRole('button', { name: 'Effacer' });

    await expect(button).toHaveText('Effacer');
    await expect(button).toHaveAccessibleDescription('Signature');
  },
);

test(
  'slot="clear-icon"',
  { tag: '@accessibility' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-signature-pad label="Label">
          <svg slot="clear-icon" viewBox="0 0 16 16" width="16" height="16">
            <path d="M3 3l10 10M13 3L3 13" stroke="currentColor" />
          </svg>
        </slab-signature-pad>`,
    );

    await expect(
      page.getByRole('button', { name: 'Clear signature' }),
    ).toBeAttached();

    await expect(page.getByText('Clear signature')).toBeHidden();
    await expect(page).toBeAccessible('slab-signature-pad');
  },
);

test(
  'readonly=${true}',
  { tag: '@accessibility' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-signature-pad label="Label" readonly></slab-signature-pad>`,
    );

    // There's nothing to clear in a signature that can't be changed.
    await expect(page.locator('slab-signature-pad')).toMatchAriaSnapshot(`
      - text: Label
      - application /^Label/
    `);

    await expect(page).toBeAccessible('slab-signature-pad');
  },
);

test(
  'disabled=${true}',
  { tag: '@accessibility' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-signature-pad label="Label" disabled></slab-signature-pad>`,
    );

    const pad = page.getByRole('application');

    await expect(pad).toHaveAttribute('aria-disabled', 'true');
    await expect(pad).toHaveAttribute('tabindex', '-1');
    await expect(page.getByRole('button')).toBeDisabled();
  },
);

test(
  'shows its validity message',
  { tag: '@accessibility' },
  async ({ callMethod, render, page }) => {
    await render(
      () =>
        html`<slab-signature-pad label="Label" required></slab-signature-pad>`,
    );

    const host = page.locator('slab-signature-pad');

    await callMethod(host, 'setCustomValidity', 'Message');
    await callMethod(host, 'reportValidity');

    const pad = page.getByRole('application');

    await expect(pad).toHaveAttribute('aria-invalid', 'true');
    await expect(pad).toHaveAccessibleDescription('Empty Message');
  },
);

// Safari's VoiceOver doesn't read an application's description.
test(
  'says whether it is signed and its description in its name in WebKit',
  { tag: '@accessibility' },
  async ({ render, page, setProperty }) => {
    await render(
      () =>
        html`<slab-signature-pad label="Label">
          <div slot="description">Description</div>
        </slab-signature-pad>`,
    );

    await page.evaluate(() => {
      Object.defineProperty(navigator, 'userAgent', {
        configurable: true,
        value:
          'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.0 Safari/605.1.15',
      });
    });

    await setProperty(page.locator('slab-signature-pad'), 'strokes', [
      [{ x: 1, y: 1 }],
    ]);

    await expect(page.getByRole('application')).toHaveAccessibleName(
      'Label Signed Description',
    );
  },
);

test(
  'is named only by its label outside WebKit',
  { tag: '@accessibility' },
  async ({ render, page, setProperty }) => {
    await render(
      () =>
        html`<slab-signature-pad label="Label">
          <div slot="description">Description</div>
        </slab-signature-pad>`,
    );

    await page.evaluate(() => {
      Object.defineProperty(navigator, 'userAgent', {
        configurable: true,
        value:
          'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/142.0.0.0 Safari/537.36',
      });
    });

    await setProperty(page.locator('slab-signature-pad'), 'strokes', [
      [{ x: 1, y: 1 }],
    ]);

    await expect(page.getByRole('application')).toHaveAccessibleName('Label');
  },
);
