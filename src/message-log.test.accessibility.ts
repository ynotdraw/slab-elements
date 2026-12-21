import { html } from 'lit';
import { expect, test } from './playwright/test.js';

test('is accessible', { tag: '@accessibility' }, async ({ render, page }) => {
  await render(
    () =>
      html`<slab-message-log label="Label" style="block-size: 200px">
        <p>One</p>
        <p>Two</p>
      </slab-message-log>`,
  );

  await expect(page).toBeAccessible('slab-message-log');
});

test(
  'is accessible when scrolled back and `busy` is set',
  { tag: '@accessibility' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-message-log label="Label" style="block-size: 100px" busy>
          <p style="block-size: 300px">One</p>
          <p>Two</p>
        </slab-message-log>`,
    );

    await expect
      .poll(() =>
        page
          .getByRole('log')
          .evaluate(
            (element) =>
              element.scrollHeight - element.scrollTop - element.clientHeight,
          ),
      )
      .toBeLessThan(1);

    await page.locator('slab-message-log').evaluate((element) => {
      element.shadowRoot?.querySelector('[part~="log"]')?.scrollTo(0, 0);
    });

    await expect(page.getByRole('button')).toBeVisible();
    await expect(page).toBeAccessible('slab-message-log');
  },
);

test(
  'is a log of its messages, with a button to the newest once scrolled back',
  { tag: '@accessibility' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-message-log label="Label" style="block-size: 100px">
          <p style="block-size: 300px">One</p>
          <p>Two</p>
        </slab-message-log>`,
    );

    await expect(page.locator('slab-message-log')).toMatchAriaSnapshot(`
      - log "Label":
        - paragraph: One
        - paragraph: Two
    `);

    await expect
      .poll(() =>
        page
          .getByRole('log')
          .evaluate(
            (element) =>
              element.scrollHeight - element.scrollTop - element.clientHeight,
          ),
      )
      .toBeLessThan(1);

    await page.locator('slab-message-log').evaluate((element) => {
      element.shadowRoot?.querySelector('[part~="log"]')?.scrollTo(0, 0);
    });

    await expect(page.locator('slab-message-log')).toMatchAriaSnapshot(`
      - log "Label":
        - paragraph: One
        - paragraph: Two
      - button "Jump to latest"
    `);
  },
);

test(
  'names its button with `latest-label`, with an icon in its place',
  { tag: '@accessibility' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-message-log
          label="Label"
          latest-label="Newest"
          style="block-size: 100px"
        >
          <p style="block-size: 300px">One</p>
          <svg aria-hidden="true" slot="latest-icon"></svg>
        </slab-message-log>`,
    );

    await expect
      .poll(() =>
        page
          .getByRole('log')
          .evaluate(
            (element) =>
              element.scrollHeight - element.scrollTop - element.clientHeight,
          ),
      )
      .toBeLessThan(1);

    await page.locator('slab-message-log').evaluate((element) => {
      element.shadowRoot?.querySelector('[part~="log"]')?.scrollTo(0, 0);
    });

    await expect(page.getByRole('button', { name: 'Newest' })).toBeVisible();

    // The icon is shown in place of the text.
    expect(
      await page
        .getByRole('button')
        .evaluate(
          (button) =>
            button.querySelector('slot')?.assignedElements()[0]?.localName,
        ),
    ).toBe('svg');
  },
);

test('busy', { tag: '@accessibility' }, async ({ render, page }) => {
  await render(
    () =>
      html`<slab-message-log label="Label">
        <p>One</p>
      </slab-message-log>`,
  );

  const log = page.getByRole('log');

  await expect(log).toHaveAttribute('aria-busy', 'false');

  await page.locator('slab-message-log').evaluate((element) => {
    element.toggleAttribute('busy', true);
  });

  await expect(log).toHaveAttribute('aria-busy', 'true');
});
