import { html } from 'lit';
import { expect, test } from './playwright/test.js';

test(
  'moves between steps with Back and Next',
  { tag: '@mouse' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-tour label="Tour" open>
          <slab-tour-step>One</slab-tour-step>
          <slab-tour-step>Two</slab-tour-step>
          <slab-tour-step>Three</slab-tour-step>
        </slab-tour>`,
    );

    const host = page.locator('slab-tour');
    const back = page.getByRole('button', { name: 'Back' });
    const next = page.getByRole('button', { name: 'Next' });

    await expect(back).toHaveAttribute('aria-disabled', 'true');

    await expect(host).not.toDispatchEvents(
      () => back.click({ force: true }),
      [{ type: 'change' }],
    );

    await expect(host).toHaveJSProperty('index', 0);

    await expect(host).toDispatchEvents(
      () => next.click(),
      [{ type: 'change', bubbles: true, cancelable: false, composed: true }],
    );

    await expect(host).toHaveJSProperty('index', 1);
    await expect(page.getByText('Two')).toBeVisible();
    await expect(page.getByText('2 of 3')).toBeVisible();
    await expect(back).toHaveAttribute('aria-disabled', 'false');

    await next.click();
    await expect(page.getByText('Three')).toBeVisible();

    await expect(host).toDispatchEvents(
      () => back.click(),
      [{ type: 'change', bubbles: true, cancelable: false, composed: true }],
    );

    await expect(host).toHaveJSProperty('index', 1);
    await expect(page.getByText('Two')).toBeVisible();
  },
);

test(
  'closes and goes back to the first step when Done is clicked',
  { tag: '@mouse' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-tour label="Tour" index="1" open>
          <slab-tour-step>One</slab-tour-step>
          <slab-tour-step>Two</slab-tour-step>
        </slab-tour>`,
    );

    const host = page.locator('slab-tour');

    await expect(page.getByRole('button', { name: 'Next' })).toBeHidden();

    await expect(host).toDispatchEvents(
      () => page.getByRole('button', { name: 'Done' }).click(),
      [
        {
          type: 'beforetoggle',
          bubbles: false,
          cancelable: false,
          composed: false,
        },
        { type: 'toggle', bubbles: false, cancelable: false, composed: false },
      ],
    );

    await expect(page.getByRole('dialog')).toBeHidden();
    await expect(host).toHaveJSProperty('returnValue', 'done');
    await expect(host).toHaveJSProperty('index', 0);

    // Opened again, at the start, and closed another way.
    await host.evaluate((element: HTMLElement & { show(): void }) => {
      element.show();
    });

    await expect(page.getByText('One')).toBeVisible();
    await page.getByRole('button', { name: 'Close tour' }).click();

    await expect(host).toHaveJSProperty('returnValue', '');
  },
);

test(
  'closes where it is when its close button is clicked',
  { tag: '@mouse' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-tour label="Tour" index="1" open>
          <slab-tour-step>One</slab-tour-step>
          <slab-tour-step>Two</slab-tour-step>
          <slab-tour-step>Three</slab-tour-step>
        </slab-tour>`,
    );

    const host = page.locator('slab-tour');

    await expect(host).not.toDispatchEvents(
      () => page.getByRole('button', { name: 'Close tour' }).click(),
      [{ type: 'change' }],
    );

    await expect(page.getByRole('dialog')).toBeHidden();
    await expect(host).not.toHaveAttribute('open');
    await expect(host).toHaveJSProperty('returnValue', '');
    await expect(host).toHaveJSProperty('index', 1);
  },
);

test(
  'lets clicks through its highlight to its anchor, and stays open',
  { tag: '@mouse' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<button id="anchor" onclick="this.textContent = 'Clicked'">
            Anchor
          </button>

          <slab-tour label="Tour" open>
            <slab-tour-step anchor="anchor" placement="right"
              >One</slab-tour-step
            >
          </slab-tour>`,
    );

    await expect(page.locator('[data-test="highlight"]')).toBeVisible();

    // The highlight is over the anchor, so this clicks where they both are.
    await page.locator('#anchor').click();

    await expect(page.locator('#anchor')).toHaveText('Clicked');
    await expect(page.getByRole('dialog')).toBeVisible();
  },
);

test(
  'stays open when something outside it is clicked',
  { tag: '@mouse' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<p>Outside</p>
          <slab-tour label="Tour" open>
            <slab-tour-step>One</slab-tour-step>
          </slab-tour>`,
    );

    await page.getByText('Outside').click();

    await expect(page.getByRole('dialog')).toBeVisible();
  },
);
