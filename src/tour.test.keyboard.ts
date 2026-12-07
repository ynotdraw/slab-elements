import { html } from 'lit';
import { expect, test } from './playwright/test.js';

test(
  'moves focus to the dialog when it opens and to each step, and back when it closes on Escape',
  { tag: '@keyboard' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<button
            onclick="document.querySelector('slab-tour').show()"
            type="button"
          >
            Take the tour
          </button>

          <slab-tour label="Tour">
            <slab-tour-step label="First">One</slab-tour-step>
            <slab-tour-step label="Second">
              Two <a href="#two">Link</a>
            </slab-tour-step>
          </slab-tour>`,
    );

    const opener = page.getByRole('button', { name: 'Take the tour' });

    await opener.press('Enter');
    await expect(page.getByRole('dialog', { name: 'First' })).toBeFocused();

    await page.getByRole('button', { name: 'Next' }).press('Enter');
    await expect(page.getByRole('dialog', { name: 'Second' })).toBeFocused();

    // From inside a step's content too.
    await page.getByRole('link', { name: 'Link' }).focus();
    await page.keyboard.press('Escape');

    await expect(page.getByRole('dialog')).toBeHidden();
    await expect(opener).toBeFocused();
  },
);

test(
  'gives focus back to an element in a shadow root',
  { tag: '@keyboard' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<div id="host"></div>

          <slab-tour label="Tour">
            <slab-tour-step>One</slab-tour-step>
          </slab-tour>`,
    );

    await page.locator('#host').evaluate((element) => {
      const button = document.createElement('button');
      button.textContent = 'Inside';

      button.addEventListener('click', () => {
        document.querySelector('slab-tour')?.show();
      });

      element.attachShadow({ mode: 'open' }).append(button);
    });

    await page.getByRole('button', { name: 'Inside' }).press('Enter');
    await expect(page.getByRole('dialog')).toBeFocused();

    await page.keyboard.press('Escape');

    await expect(page.getByRole('button', { name: 'Inside' })).toBeFocused();
  },
);

test(
  "leaves focus where it is when it closes while focus isn't in it",
  { tag: '@keyboard' },
  async ({ render, setProperty, page }) => {
    await render(
      () =>
        html`<button type="button">Opener</button>
          <input aria-label="Elsewhere" />

          <slab-tour label="Tour">
            <slab-tour-step>One</slab-tour-step>
          </slab-tour>`,
    );

    await page.getByRole('button', { name: 'Opener' }).focus();
    await setProperty(page.locator('slab-tour'), 'open', true);
    await expect(page.getByRole('dialog')).toBeFocused();

    await page.getByRole('textbox', { name: 'Elsewhere' }).focus();

    // Escape outside it is left to whatever has focus.
    await page.keyboard.press('Escape');
    await expect(page.getByRole('dialog')).toBeVisible();

    await setProperty(page.locator('slab-tour'), 'open', false);

    await expect(page.getByRole('dialog')).toBeHidden();

    await expect(
      page.getByRole('textbox', { name: 'Elsewhere' }),
    ).toBeFocused();
  },
);

test(
  'keeps an enclosing dialog open on Escape',
  { tag: '@keyboard' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<dialog>
          <slab-tour label="Tour" open>
            <slab-tour-step>One</slab-tour-step>
          </slab-tour>
        </dialog>`,
    );

    await page.locator('dialog').evaluate((element: HTMLDialogElement) => {
      element.showModal();

      element
        .querySelector('slab-tour')
        ?.shadowRoot?.querySelector<HTMLElement>('[part="popover"]')
        ?.focus();
    });

    await page.keyboard.press('Escape');

    await expect(page.locator('slab-tour')).not.toHaveAttribute('open');
    await expect(page.locator('dialog')).toHaveAttribute('open');
  },
);
